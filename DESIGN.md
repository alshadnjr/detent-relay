# Design notes

Scope: the shifter window as a desktop app.

- Look: the existing skeuomorphic theme stays. A visual redesign needs its own pull request and approval.
- All five gear buttons are fully visible at the smallest window size, 360 x 730.
- The status line says what went wrong and what to do, for example "No tmux session 'detent0'. Start one: tmux new -s detent0 gemini". It never repeats only the failed command.
- The status pill shows the session being controlled, not the one in the settings file.
- Settings that cannot be saved stay open with the reason.
- Fonts ship with the app. The window makes no network requests.
