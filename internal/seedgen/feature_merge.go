package seedgen

// M55-02: 差分 CSV(既存キャラ向けの外部ツールの出力)を seed CSV の 26 列目へ合わせ込む(-mode feature-merge)。
//
// 差分 CSV の形(§D の 6 ・7)＝ヘッダ move_code,feature_ja。値か "-" を書いた行と、値を消した行(空)だけが在る。
//   - 差分の move_code で行を引き、feature_ja を上書きする。差分の値が空なら空にする(「消した」)。
//   - 差分に無い行は元のまま。
//   - 元の CSV が 25 列なら、26 列(末尾 feature_ja)にして書く。
//
// ★★1〜25 列目は 1 バイトも変えない(指示書 §4.3)。⇒ encoding/csv で書き戻さない。
//   読むのは encoding/csv だが、書くのは「元のバイト列に 26 列目だけを継ぎ足す ・差し替える」である。
//   レコードの範囲は csv.Reader.InputOffset、26 列目の始まりは csv.Reader.FieldPos で取る。
//   ⇒ 引用 ・改行 ・行末の形(LF ／ CRLF ・最後の行の改行の有無)・最後のレコードの後ろのバイトは元のまま残る。
//   ★BOM 付きの CSV は扱わない —— 元の CSV は Read が先に止める(ヘッダ 1 列目の誤り)。今の 32 本に BOM は無い。
//   ★書き戻すと、今の CSV の書き方(引用は要るときだけ ・末尾の空白は引用しない)を encoding/csv が
//   たまたま再現するかどうかに 1〜25 列目が依存する。継ぎ足しなら依存しない。

import (
	"bytes"
	"encoding/csv"
	"fmt"
	"io"
	"reflect"
	"strings"
)

// utf8BOM は UTF-8 の BOM。差分 CSV ・訳のファイルに付いていたら、ヘッダの誤りではなく BOM として止める(レビュー 低-5)。
const utf8BOM = "\ufeff"

// featureDiffColumns は差分 CSV のヘッダ。
var featureDiffColumns = []string{"move_code", csvColumnFeatureJA}

// FeatureChange は合わせ込みで値が変わる行 1 つ(前後の空白を落とした値で比べる)。
type FeatureChange struct {
	Line     int // 元の CSV の行番号(ヘッダ＝1。レコードの始まりの行)
	MoveCode string
	Old      string
	New      string
}

// ReadFeatureDiff は差分 CSV を読み、move_code → feature_ja(前後の空白を落とした値)を返す。順は order。
// ヘッダが move_code,feature_ja でない ／ 空の move_code ／ 同じ move_code の 2 回目は止める。
func ReadFeatureDiff(r io.Reader) (values map[string]string, order []string, err error) {
	cr := csv.NewReader(r)
	cr.FieldsPerRecord = len(featureDiffColumns)
	header, err := cr.Read()
	if err == nil && strings.HasPrefix(header[0], utf8BOM) {
		return nil, nil, fmt.Errorf("差分 CSV に BOM が付いている(BOM を外して UTF-8 で保存し直すこと)")
	}
	if err != nil {
		return nil, nil, fmt.Errorf("差分 CSV のヘッダを読めない(ヘッダは %s): %w", strings.Join(featureDiffColumns, ","), err)
	}
	for i, want := range featureDiffColumns {
		if strings.TrimSpace(header[i]) != want {
			return nil, nil, fmt.Errorf("差分 CSV のヘッダ %d 列目 = %q, want %q(ヘッダは %s)",
				i+1, header[i], want, strings.Join(featureDiffColumns, ","))
		}
	}
	values = map[string]string{}
	line := 1
	for {
		rec, err := cr.Read()
		if err == io.EOF {
			break
		}
		line++
		if err != nil {
			return nil, nil, fmt.Errorf("差分 CSV の line %d: %w", line, err)
		}
		code := strings.TrimSpace(rec[0])
		if code == "" {
			return nil, nil, fmt.Errorf("差分 CSV の line %d: move_code が空", line)
		}
		if _, dup := values[code]; dup {
			return nil, nil, fmt.Errorf("差分 CSV の line %d: move_code %q が 2 回ある", line, code)
		}
		values[code] = strings.TrimSpace(rec[1])
		order = append(order, code)
	}
	return values, order, nil
}

// MergeFeatureDiff は seed CSV(src)へ差分 CSV(diff)を合わせ込んだバイト列と、値が変わる行を返す。
//
// 止める条件(指示書 §4.3)＝元の CSV が読めない ／ 差分のヘッダが move_code,feature_ja でない ／
// 差分の move_code が元の CSV に無い ／ 差分に同じ move_code が 2 回ある。★止めたときは何も返さない
// (呼び出し側は元の CSV を書き換えない)。
func MergeFeatureDiff(src, diff []byte) ([]byte, []FeatureChange, error) {
	rows, err := Read(bytes.NewReader(src), 0)
	if err != nil {
		return nil, nil, fmt.Errorf("元の CSV: %w", err)
	}
	values, order, err := ReadFeatureDiff(bytes.NewReader(diff))
	if err != nil {
		return nil, nil, err
	}
	known := map[string]bool{}
	for _, r := range rows {
		known[r.MoveCode] = true
	}
	var unknown []string
	for _, code := range order {
		if !known[code] {
			unknown = append(unknown, code)
		}
	}
	if len(unknown) > 0 {
		return nil, nil, fmt.Errorf("差分の move_code が元の CSV に無い(%d 件): %s", len(unknown), strings.Join(unknown, ", "))
	}

	out, changes, err := spliceFeatureColumn(src, values)
	if err != nil {
		return nil, nil, err
	}
	if err := verifyFeatureMerge(rows, out, values); err != nil {
		return nil, nil, err
	}
	return out, changes, nil
}

// spliceFeatureColumn は src の各レコードの 26 列目を values で継ぎ足す ・差し替える。
// values に無い行は、25 列なら空の 26 列目を足し、26 列ならバイトをそのまま残す。
func spliceFeatureColumn(src []byte, values map[string]string) ([]byte, []FeatureChange, error) {
	lineStarts := []int{0} // lineStarts[n-1] = n 行目の始まりのバイト位置
	for i, c := range src {
		if c == '\n' {
			lineStarts = append(lineStarts, i+1)
		}
	}
	cr := csv.NewReader(bytes.NewReader(src))
	cr.FieldsPerRecord = -1 // 列の数は Read が先に確かめている(25 か 26 にそろっている)

	var out bytes.Buffer
	var changes []FeatureChange
	prev := 0
	header := true
	for {
		rec, err := cr.Read()
		if err == io.EOF {
			break
		}
		if err != nil {
			return nil, nil, fmt.Errorf("元の CSV: %w", err)
		}
		end := int(cr.InputOffset())
		raw := src[prev:end]
		prev = end
		body, term := splitRecordTerminator(raw)
		startLine, _ := cr.FieldPos(0)

		if header {
			header = false
			out.Write(body)
			if len(rec) == len(csvColumns) {
				out.WriteString("," + csvColumnFeatureJA)
			}
			out.Write(term)
			continue
		}

		code := strings.TrimSpace(rec[1])
		newVal, inDiff := values[code]
		oldVal := ""
		if len(rec) > len(csvColumns) {
			oldVal = strings.TrimSpace(rec[len(csvColumns)])
		}
		switch {
		case len(rec) == len(csvColumns):
			// 25 列: 末尾へ 26 列目を足す(差分に無い行は空)。
			out.Write(body)
			out.WriteString(",")
			if inDiff {
				out.WriteString(csvField(newVal))
			}
		case !inDiff || newVal == oldVal:
			// 26 列で差分に無い(または値が同じ): バイトをそのまま残す。
			out.Write(body)
		default:
			// 26 列で値が変わる: 26 列目の始まりから後ろだけを差し替える。
			line, col := cr.FieldPos(len(csvColumns))
			off := lineStarts[line-1] + col - 1 - (end - len(raw))
			if off < 0 || off > len(body) {
				return nil, nil, fmt.Errorf("元の CSV の line %d: 26 列目の位置を求められない", startLine)
			}
			out.Write(body[:off])
			out.WriteString(csvField(newVal))
		}
		out.Write(term)
		if inDiff && newVal != oldVal {
			changes = append(changes, FeatureChange{Line: startLine, MoveCode: code, Old: oldVal, New: newVal})
		}
	}
	// ★最後のレコードの後ろのバイト(ファイル末尾の空行など。encoding/csv はレコードとして返さない)も残す
	//   (レビュー 中-1。落とすと 1〜25 列目の外でもファイルが変わる)。
	out.Write(src[prev:])
	return out.Bytes(), changes, nil
}

// splitRecordTerminator はレコードの生のバイトを本体と行末(\r\n ／ \n ／ 無し)に分ける。
func splitRecordTerminator(raw []byte) (body, term []byte) {
	switch {
	case bytes.HasSuffix(raw, []byte("\r\n")):
		return raw[:len(raw)-2], raw[len(raw)-2:]
	case bytes.HasSuffix(raw, []byte("\n")):
		return raw[:len(raw)-1], raw[len(raw)-1:]
	default:
		return raw, nil
	}
}

// csvField は 1 つの値を CSV のフィールドとして書いた形を返す(引用は encoding/csv の規則＝要るときだけ)。
func csvField(v string) string {
	var b bytes.Buffer
	w := csv.NewWriter(&b)
	_ = w.Write([]string{v})
	w.Flush()
	return strings.TrimSuffix(b.String(), "\n")
}

// verifyFeatureMerge は合わせ込んだ結果を読み直し、26 列目の外の値が元と同じで、26 列目が期待どおりかを確かめる。
// ★継ぎ足しの誤り(位置の取り違え等)を、書く前に捕まえるための自己検査である。
func verifyFeatureMerge(before []MoveRow, out []byte, values map[string]string) error {
	after, err := Read(bytes.NewReader(out), 0)
	if err != nil {
		return fmt.Errorf("合わせ込んだ結果を読み直せない(書かない): %w", err)
	}
	if len(after) != len(before) {
		return fmt.Errorf("合わせ込んだ結果の行の数 = %d, 元 = %d(書かない)", len(after), len(before))
	}
	for i := range before {
		want := before[i].FeatureJA
		if v, ok := values[before[i].MoveCode]; ok {
			want = v
		}
		if after[i].FeatureJA != want {
			return fmt.Errorf("合わせ込んだ結果の %s の feature_ja = %q, want %q(書かない)", before[i].MoveCode, after[i].FeatureJA, want)
		}
		a, b := before[i], after[i]
		a.FeatureJA, b.FeatureJA = "", ""
		if !reflect.DeepEqual(a, b) {
			return fmt.Errorf("合わせ込んだ結果の %s の 1〜25 列目が元と違う(書かない)", before[i].MoveCode)
		}
	}
	return nil
}
