# Museum Handling Kit Routes

Assign finite sets of teaching replicas to simultaneous museum activities, then see what each station receives and which roles are still unfilled.

![Sample run from Museum Handling Kit Routes](docs/demo.webp)

## Run

Install Node.js 22 or newer. Run these commands from the repository root.

```sh
node app.mjs sample.json
```

Replace `sample.json` with a JSON file following the same structure. The app prints a JSON report to standard output.

Enter one inventory record per physical teaching replica and one slot per object needed in the same activity rotation. A replica must have every tag in a slot's needs list. The matcher maximizes the number of filled slots without reusing a replica. It can reassign an earlier slot to let a later slot use its only match. Group and inventory order make equivalent matchings repeatable.

## Verify

Run `python check.py` with Python 3.11 or newer after the build step when applicable. The check verifies the bundled scenario and confirms that an invalid input returns an error.
