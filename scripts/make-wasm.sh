#!/bin/sh
# make for the WebAssembly build. Stockfish's Makefile adds flags for the machine it
# runs on, and on a Mac those are flags Emscripten refuses, so it is told it is Linux.
exec make KERNEL=Linux TARGET_KERNEL=Linux "$@" -j4
