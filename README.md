# LRN Answers

[**Open LRN-Review.js**](./LRN-Review.js) · [View raw script](https://raw.githubusercontent.com/shalakolee/LRN-Answers/main/LRN-Review.js)

LRN Review 5.3 is a standalone browser script for courses you can access. It shows answer highlights and matching arrows directly on compatible lessons and adds playback controls for visible videos. Use it where your course rules permit review tools. The script never selects answers, submits forms, or updates completion records.

## Open the page console

Use the developer tools for the course tab. The shortcuts below open the page console in modern desktop browsers.

| Browser | Windows or Linux | macOS |
| --- | --- | --- |
| [Chrome](https://developer.chrome.com/docs/devtools/shortcuts) or [Edge](https://learn.microsoft.com/en-us/microsoft-edge/devtools/shortcuts/) | Ctrl + Shift + J | Command + Option + J |
| [Firefox Web Console](https://source.firefox.dev/docs/devtools-user/keyboard_shortcuts/index.html) | Ctrl + Shift + K | Command + Option + K |
| [Safari Web Inspector](https://webkit.org/web-inspector/enabling-web-inspector/) | — | Command + Option + I, then select **Console** |

In Safari, first enable **Safari → Settings → Advanced → Show features for web developers**. In other desktop browsers, look for **Developer Tools → Console**. Browser settings, player versions and frame access can affect which features work.

## Run LRN Review

1. Open [LRN-Review.js](./LRN-Review.js), review the code and copy the complete [raw script](https://raw.githubusercontent.com/shalakolee/LRN-Answers/main/LRN-Review.js).
2. Open your signed-in course and wait for the lesson to appear. If you ran an older version in this tab, save your progress and reload once to clear its listeners.
3. Open the page console using the table above. **Stay in the top-level course launcher**. The script checks accessible nested frames automatically.
4. Paste the complete script into the console and press **Enter**. Look for the **LRN Review** panel.
5. Run the script again after a full reload or in a new tab. Within the same page, the panel follows lesson and launcher changes.

**Optional shortcut for repeat use** — If your developer tools support saved snippets, save the script as **LRN Review** and run it from the course tab. In Chrome and Edge, look under **Sources → Snippets**.

## On-page graphics

**Page marks** is on by default. Toggle it in the panel to hide or restore the graphics. Your browser remembers the setting. Minimize the panel to keep the lesson in view. Closing the panel clears its marks.

| Activity | What to look for |
| --- | --- |
| Single or multiple choice | A green outline and checkmark on each visible choice explicitly marked correct in the course data. |
| Matching | Green arrows link cards, with the same number on both ends. Hover over a card or focus its row in the panel to isolate a pair. On narrow layouts, use the numbers when there is no space for an arrow. |
| Sorting | The current card points to its category when the player exposes an explicit mapping. **Current** shows the identified card and destination. **All** lists the available mappings. |

Click or drag the lesson controls normally. The graphics let pointer events pass through. If labels repeat, scroll both cards into view and check **Current**. The script leaves ambiguous targets unmarked.

## Video controls

Bring a supported HTML video into view to show **Play**, **Pause**, speed presets (**1×**, **2×**, **4×**, **6×**, **10×**) and **Restore**. The panel shows the actual playback speed, elapsed time and estimated time remaining at that rate. When multiple videos are visible, the panel prioritizes a playing video, then the largest visible player.

**Restore** returns to the rate in use before the first speed change. The script also attempts to restore that rate when the video leaves view, you switch videos or you close the panel. A later speed change in the native player takes precedence.

Some players limit playback speed or mute audio at high rates. If the controls are missing, start the video in the course player and bring it into view. Videos inside inaccessible frames or custom players may only work through their native controls. The course determines completion. The timer estimates playback time only.

## Use the panel

- **Current** follows the question on screen. A green check means the available data marks the choice as correct. Several choices can have checks. Unmarked choices stay neutral. If several questions match equally, use **All** to search by wording.
- **All** groups detected questions by lesson. With the search field empty, the panel scrolls to the active question when it changes. Page marks work in both tabs. Search includes question text, context, lesson names and options. The count reflects the data the player has made available so far.
- **Copy current** copies one question. **Copy view** copies every filtered result, including results in collapsed groups.
- **Refresh** rescans the page and retries a failed lookup. **IDs** shows identifiers and the matching method. The debugger toggle appears only when the player has a compatible debugger panel.
- Drag the header or use **⇄** to switch sides. Resize from the lower right. **−** minimizes the panel while tracking continues. **×** stops tracking and closes it.

## Compatibility

The script recognizes common LRN JSON and XML structures for topics, lessons, pages, quizzes, adaptive questions and assessments. It checks supported player objects and embedded JSON. If needed, on an HTTPS launcher at `course.lrn.com` or a subdomain with a numeric course ID, it uses the signed-in player's same-origin session verification and course data requests. It does not persist authentication tokens or send course data to another service. The browser stores view and layout preferences locally. Copying text puts it on your clipboard.

**Visible page** means the panel is using accessible controls on screen. It cannot confirm the right choices from those controls alone. A custom template, isolated frame, image-only activity, server-only grading or a player that supplies only one lesson may limit coverage. The panel does not infer missing answer keys. A panel entry can appear without a page mark if the script cannot locate a unique visible control in an accessible frame.

## Troubleshooting

If **All** shows `StartFragment` or `EndFragment` around a question, replace your saved snippet with the latest script and run it again. Version 5.3 strips invisible HTML comments from prompts, context and answer labels before matching. You can check the running version with `lrnPageDebug().version`.

For scenarios split across paragraphs, keep the story, closing question and answer rows in view together. The script reads visible text within each accessible frame. It uses the scenario to distinguish questions with identical Yes/No choices.

| Status beside Page marks | Meaning |
| --- | --- |
| **No unique question** | The visible content does not identify a single course question. Try scrolling the scenario into view. |
| **No marked answer** | The question was identified, but the available data does not mark an answer. |
| **No unique visible target** | The question has a marked answer, but its on-page control could not be identified uniquely. |
| **1 choice marked** | The script identified the answer row and added its visual mark. You still choose the response yourself. |

If **Current** is empty, open a question, scroll it into view, choose **Refresh**, then check **All**. If the session has expired, sign back in normally and rerun the snippet. If you see a lesson menu, open the lesson first.

Optional commands in the DevTools console after running the snippet

| Command | Effect |
| --- | --- |
| `lrnPageDebug()` | Show version, frame document count, source, match method, mark count, video detection and errors. |
| `lrnWatchStop()` | Pause tracking and remove on-page marks and video controls while keeping the panel open. |
| `lrnPanelClose()` | Stop tracking, cancel pending requests and remove the panel. |
| `lrnAnswers({watch:true})` | Restart automatic detection and tracking. |
| `lrnAnswers({watch:true, graphics:false})` | Start with page marks hidden. |
| `await lrnFetch({watch:true})` | Request a fresh copy from a supported launcher. |
| `await lrnAnswers(myCourseData, {watch:true})` | Use your own course object, JSON string or XML string in place of automatic lookup. |

The earlier `lrnFetchDebug()` and `lrnWatchDebug()` commands return the same limited diagnostics as `lrnPageDebug()`. No authentication details are included.
