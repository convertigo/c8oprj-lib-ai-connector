#!/bin/sh
# Unit tests of the pure JavaScript of lib_AIConnector (js/agentrunner_key.js), with the Rhino shell of Convertigo Studio.
# Override the jar with RHINO_JAR=/path/to/rhino.jar.
set -e
here=$(cd "$(dirname "$0")/.." && pwd)
jar=${RHINO_JAR:-$(ls /Applications/ConvertigoStudio.app/Contents/Eclipse/plugins/com.twinsoft.convertigo.studio_*/lib/dependencies-*.jar 2>/dev/null | tail -1)}
if [ -z "$jar" ]; then
  echo "Rhino not found: set RHINO_JAR" >&2
  exit 2
fi
java_home=$(/usr/libexec/java_home -v 17 2>/dev/null || /usr/libexec/java_home 2>/dev/null || true)
java=${java_home:+$java_home/bin/}java
"$java" -Dai.projectDir="$here" -cp "$jar" org.mozilla.javascript.tools.shell.Main -version 200 "$here/tests/agentrunner_key_test.js" && exec "$java" -Dai.projectDir="$here" -cp "$jar" org.mozilla.javascript.tools.shell.Main -version 200 "$here/tests/agentrunner_model_test.js"
