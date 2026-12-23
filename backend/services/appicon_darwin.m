// The launcher's own icon on macOS (appicon_darwin.go). Compiled with ARC, like
// activity_darwin.m.

#import <AppKit/AppKit.h>

#include "appicon_darwin.h"

// These run on Go's threads, which have no autorelease pool of their own.

void kapitalShowAppIcon(const void *png, int size) {
    @autoreleasepool {
        NSData *data = png ? [NSData dataWithBytes:png length:(NSUInteger)size] : nil;
        dispatch_async(dispatch_get_main_queue(), ^{
            // The built-in icon is set as a picture of its own: with nil the Dock
            // goes back to the icon it read when the app started, which is the
            // custom one if the bundle had it then.
            NSImage *image =
                data ? [[NSImage alloc] initWithData:data]
                     : [[NSImage alloc] initWithContentsOfFile:[[NSBundle mainBundle] pathForResource:@"iconfile"
                                                                                               ofType:@"icns"]];
            [NSApp setApplicationIconImage:image];
        });
    }
}

int kapitalSetBundleIcon(const char *path, const void *png, int size) {
    @autoreleasepool {
        NSString *file = path ? [NSString stringWithUTF8String:path] : nil;
        if (file == nil) return 0;
        NSImage *image = nil;
        if (png != NULL) {
            image = [[NSImage alloc] initWithData:[NSData dataWithBytes:png length:(NSUInteger)size]];
            if (image == nil) return 0;
        }
        // Safe on any thread, one at a time (App.iconMu).
        // https://developer.apple.com/documentation/appkit/nsworkspace/seticon(_:forfile:options:)
        return [[NSWorkspace sharedWorkspace] setIcon:image forFile:file options:0] ? 1 : 0;
    }
}
