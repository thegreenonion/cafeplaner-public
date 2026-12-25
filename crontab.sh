#!/bin/sh
set -eu
echo '0 6 * * * curl -fsS -X POST http://app:3000/api/cron/shift-reminder -H "Authorization: Bearer ${CRON_SECRET}" >/dev/null' > /etc/crontabs/root
