# Looking at a change in the browser

Step 5 of "Picking up work" in the README: a change to what the user sees is looked at in the running app before the pull request. This page covers what an agent needs for that beyond `pnpm dev`.

## Reaching a state the app does not show by itself

Some states need the socket to misbehave: the skeleton and the dash before the first price, and from #6 stale prices and reconnecting. Replace `WebSocket` before the page loads. With the chrome-devtools tools, pass this as `initScript` to `navigate_page`:

```js
window.WebSocket = class extends EventTarget {
  constructor() {
    super();
    this.readyState = 0;
    this.OPEN = 1;
  }
  send() {}
  close() {}
};
```

The socket never opens, so no quote arrives: a reload shows the skeleton, and 5 s later the dash. To see a state that needs some quotes first, extend the class to dispatch `open` and `message` events with messages built like those in `apps/web/src/test-live.tsx`.

## Screenshots

Save them under `test-results/` in the repo: it is ignored by git, and the browser tools can write there but not to a temporary folder outside the repo.

## Evidence in the pull request

`gh` cannot upload images. Describe what the screenshot shows in the template's evidence and give its path; the person who opens the pull request drags the image in.
