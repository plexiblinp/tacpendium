// Vite の `?raw` で読むテキスト(M51-02b §9.4-1。外部の AI に貼るプロンプト本文 ・取り込める例)。
// ★tsconfig の types に vite/client を入れていないため、ここで `*.txt?raw` だけを宣言する。
declare module "*.txt?raw" {
  const content: string;
  export default content;
}
