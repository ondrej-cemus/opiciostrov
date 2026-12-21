export PLAYWRIGHT_BROWSERS_PATH="$PWD/../v301/test-browsers"
for i in "$@"; do echo start "$i"; python -u "$i.py" >"logs/$i.result" 2>&1; echo "$i" $?; done
