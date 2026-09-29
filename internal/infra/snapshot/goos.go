package snapshot

import "runtime"

// currentGOOS は Classify が使う OS 名(classifyFor の既定)。
var currentGOOS = runtime.GOOS
