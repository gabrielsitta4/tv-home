#!/bin/sh
set -e
cd "$(dirname "$0")/.."
rm -rf dist
mkdir dist
ares-package app service -o dist --no-minify
cp -r settings dist/settings
mkdir dist/settings/fonts
cp app/fonts/* dist/settings/fonts/
cp app/icon.png app/largeIcon.png dist/settings/
ares-package dist/settings -o dist --no-minify
rm -r dist/settings
ls dist
