//go:build windows

package permtest

import "testing"

// setUmask022 は Windows では呼ばれない(Prepare が先に飛ばす)。
func setUmask022(t *testing.T) { t.Helper() }
