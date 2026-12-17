# LRN Answers

[**Open LRN-Review.js**](./LRN-Review.js) · [View raw script](https://raw.githubusercontent.com/shalakolee/LRN-Answers/main/LRN-Review.js)

LRN Review 5.0 is a standalone JavaScript snippet for reviewing questions in an LRN course you have access to. Use it where your course rules permit review tools. The script never selects answers, submits forms, or updates completion records.

## Run in Microsoft Edge

1. Open your signed-in course and wait for the lesson to appear. If you already ran the previous script in this tab, save your progress and reload once to clear any old listeners.
2. Open DevTools with **Option + Command + I** on Mac or **Ctrl + Shift + I** on Windows.
3. Under **Sources → Snippets**, create a snippet named **LRN Review**. If Snippets is hidden, look in the overflow menu of the Sources sidebar.
4. Copy the [raw script](https://raw.githubusercontent.com/shalakolee/LRN-Answers/main/LRN-Review.js), paste it into the snippet, save it and run with **Command + Enter** on Mac or **Ctrl + Enter** on Windows. Leave the execution context at the top-level launcher. The script checks accessible nested frames automatically.
5. Reuse the same saved snippet for other courses. Run it again after a full reload or in a new tab. Within the same page it watches for lesson and launcher changes.

## Use the panel

- **Current** follows the question on screen. A green check means the available data marks the choice as correct. Several choices can have checks. Unmarked choices stay neutral. If several questions match equally, use **All** to search by wording.
- **All** groups detected questions by lesson. Search includes question text, context, lesson names and options. The count reflects the data the player has made available so far.
- **Copy current** copies one question. **Copy view** copies every filtered result, including results in collapsed groups.
- **Refresh** rescans the page and retries a failed lookup. **IDs** shows identifiers and the matching method. The debugger toggle appears only when the player has a compatible debugger panel.
- Drag the header or use **⇄** to switch sides. Resize from the lower right. **−** minimizes the panel while tracking continues. **×** stops tracking and closes it.

## Compatibility

The script recognizes common LRN JSON and XML structures for topics, lessons, pages, quizzes, adaptive questions and assessments. It checks supported player objects and embedded JSON. If needed, on an HTTPS launcher at `course.lrn.com` or a subdomain with a numeric course ID, it uses the signed-in player's same-origin session verification and course data requests. It does not persist authentication tokens or send course data to another service. The browser stores view and layout preferences locally. Copying text puts it on your clipboard.

**Visible page** means the panel is using accessible controls on screen. It cannot confirm the right choices from those controls alone. A custom template, isolated frame, image-only activity, server-only grading or a player that supplies only one lesson may limit coverage. The panel does not infer missing answer keys. Green checks appear inside the panel.

## Troubleshooting

If **Current** is empty, open a question, scroll it into view, choose **Refresh**, then check **All**. If the session has expired, sign back in normally and rerun the snippet. If you see a lesson menu, open the lesson first.

Optional commands in the DevTools console after running the snippet

| Command | Effect |
| --- | --- |
| `lrnPageDebug()` | Show version, frame document count, source, match method, loading status and errors. |
| `lrnWatchStop()` | Pause tracking while keeping the panel open. |
| `lrnPanelClose()` | Stop tracking, cancel pending requests and remove the panel. |
| `lrnAnswers({watch:true})` | Restart automatic detection and tracking. |
| `await lrnFetch({watch:true})` | Request a fresh copy from a supported launcher. |
| `await lrnAnswers(myCourseData, {watch:true})` | Use your own course object, JSON string or XML string in place of automatic lookup. |

The earlier `lrnFetchDebug()` and `lrnWatchDebug()` commands return the same limited diagnostics as `lrnPageDebug()`. No authentication details are included.
