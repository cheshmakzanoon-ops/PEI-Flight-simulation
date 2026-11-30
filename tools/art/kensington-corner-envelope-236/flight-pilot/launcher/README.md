# Local playtest launcher

The launcher binds to `127.0.0.1` only and serves the packaged simulator
files. It opens the dedicated Kensington departure. Use `--original` to
start with the stock building or `--no-browser` to print the address.
No tools, accounts, API keys or online image service are needed beyond
Python and a WebGL2 browser.

The downloadable ZIP includes the exact static bytes used by the verified
private flight. The three root files are the launcher, instructions and a
per-file checksum index; they do not modify the simulator. The two [launcher
checks](LAUNCHER-REPLAY.json) exercise the shipped files and actual packed
Kensington building range in both modes. They are not another game flight.
The [ZIP receipt](ZIP-RECEIPT.json) records the complete portable bundle hash.
