package models

// WorldInfo is what a chapter's settings page shows about its downloadable
// world (issue 387): the published zip and what the instance already has.
// Nothing here names a path the caller may send back.
type WorldInfo struct {
	ChapterID string `json:"chapterId"`
	// Available is whether a download can start now. When false, Reason says
	// why in a sentence the page shows as it is, or is empty when the only
	// reason is that the game runs: the page says that once.
	Available bool   `json:"available"`
	Reason    string `json:"reason"`
	// SaveName is the save's folder under saves/, the chapter's name.
	SaveName  string `json:"saveName"`
	SizeBytes int64  `json:"sizeBytes"`
	// Exists is whether the instance already has a save of that name. A
	// download moves it to a backup folder beside it, so the page asks first.
	Exists bool `json:"exists"`
	// PartialBytes is what an earlier download of this zip left, which the
	// next one continues from.
	PartialBytes int64 `json:"partialBytes"`
	Running      bool  `json:"running"`
	Downloading  bool  `json:"downloading"`
}

// WorldDownloadProgress is one world:download event. Phase is "queued" (another
// chapter's world downloads first), "checking", "downloading", "verifying",
// "unpacking", "placing", "done", "cancelled" or "failed". Received and Total are bytes of the zip while it downloads and of
// the unpacked files while it unpacks.
type WorldDownloadProgress struct {
	ChapterID string `json:"chapterId"`
	Phase     string `json:"phase"`
	Received  int64  `json:"received"`
	Total     int64  `json:"total"`
	Error     string `json:"error,omitempty"`
}
