// The launcher's own icon on macOS (appicon_darwin.go): what Go calls.
//
// Plain C types only, because cgo copies this file into the Go preamble.
#ifndef KAPITAL_SERVICES_APPICON_DARWIN_H
#define KAPITAL_SERVICES_APPICON_DARWIN_H

// kapitalShowAppIcon sets the running app's icon from a picture's bytes, which
// it copies, or to the bundle's built-in icon when png is NULL.
void kapitalShowAppIcon(const void *png, int size);

// kapitalSetBundleIcon sets the custom icon of the bundle at path, a UTF-8
// string, or removes it when png is NULL. It returns 1 when macOS did it.
int kapitalSetBundleIcon(const char *path, const void *png, int size);

#endif
