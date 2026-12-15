#!/bin/zsh
if [ ! -x rmbg/bin/python ]; then
  python3 -m venv rmbg
  rmbg/bin/pip install -q --disable-pip-version-check rembg onnxruntime pillow numpy scipy
fi
rmbg/bin/python stage1.py
