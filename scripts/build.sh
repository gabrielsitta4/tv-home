#!/bin/sh
set -e
cd "$(dirname "$0")/.."
rm -rf dist
mkdir dist
ares-package app service -o dist --no-minify
ls dist
