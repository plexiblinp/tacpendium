//go:build !windows

package permtest

import (
	"syscall"
	"testing"
)

func setUmask022(t *testing.T) {
	t.Helper()
	prev := syscall.Umask(0o022)
	t.Cleanup(func() { syscall.Umask(prev) })
}
