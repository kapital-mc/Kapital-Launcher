//go:build !windows && (!darwin || !cgo)

package services

// Windows and macOS are the systems the launcher ships for (ADR-7).
func showAppIcon(_, _ string) error { return nil }

func keepAppIcon(_, _ string) error { return nil }
