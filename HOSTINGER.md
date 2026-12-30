# UNBLAK · Hostinger private staging

This optional plan assumes an isolated Ubuntu VPS with root-managed systemd services and persistent SQLite storage. Confirm the capabilities of the actual plan before using it. Only a local service rehearsal was performed. No hosting or DNS changes were made.

Use only fictional records. This package keeps both Node listeners on loopback. No domain, public reverse proxy, payment credentials or real customer data are needed. Windows local use still starts with Start-Private.cmd.

## Prepare an isolated Linux host

These commands assume a fresh Ubuntu VPS with systemd, an SSH account with sudo rights, SSH key access and Node 24 available at /usr/bin/node. Confirm the SSH host fingerprint in a trusted provider console. Allow only your SSH access in the firewall. Keep port 3030 private. Use a fresh host or have the administrator reconcile existing service names and paths first.

In Windows PowerShell, replace USER and VPS_IP with the provisioned SSH details. Use your configured SSH port if it differs from the default. See [Hostinger’s SSH guide](https://www.hostinger.com/support/5723772-how-to-connect-to-your-vps-via-ssh-at-hostinger/).

~~~powershell
scp "$HOME\Downloads\UNBLAK-Museum-13-Private-Upgrade.zip" USER@VPS_IP:~/
ssh USER@VPS_IP
~~~

Run the following in a new Bash shell on the VPS. Stop on errors. The installer assumes unzip is installed. Use only the clean release ZIP from your private Library. Compare its SHA-256 with the delivery receipt before extracting. The internal file manifest detects copying errors and does not authenticate the publisher.

~~~bash
set -eu
umask 077
/usr/bin/node -e 'if(process.versions.node.split(".")[0]!=="24")process.exit(1)'
mkdir "$HOME/unblak-vps-01"
cd "$HOME/unblak-vps-01"
unzip -q "$HOME/UNBLAK-Museum-13-Private-Upgrade.zip"
sha256sum --check --quiet SHA256SUMS.txt
/usr/bin/node Verify-Private.mjs
/usr/bin/node Check-VPS.mjs
systemd-analyze verify deploy/unblak.service deploy/unblak-backup.service deploy/unblak-backup.timer
~~~

## First installation only

Keep the release read-only for the service account. A fresh install starts with empty business records. If a database already exists, stop here and plan its migration. Do not replace an existing release, credential or database.

~~~bash
sudo test ! -e /opt/unblak/current
sudo test ! -e /var/lib/unblak
sudo test ! -e /etc/unblak
sudo useradd --system --user-group --no-create-home --shell /usr/sbin/nologin unblak
sudo install -d -m 0755 /opt/unblak
sudo mkdir /opt/unblak/release-01
sudo cp -R Run Source deploy /opt/unblak/release-01/
sudo chown -R root:root /opt/unblak/release-01
sudo chmod -R u=rwX,go=rX /opt/unblak/release-01
sudo ln -s /opt/unblak/release-01 /opt/unblak/current
sudo install -d -m 0700 /etc/unblak
sudo /usr/bin/node -e 'require("node:fs").writeFileSync("/etc/unblak/owner",require("node:crypto").randomBytes(32).toString("hex"),{flag:"wx",mode:0o600})'
sudo install -d -m 0700 -o unblak -g unblak /var/lib/unblak
sudo -u unblak sh -ec 'umask 077; cd /opt/unblak/current/Run; export UNBLAK_DB_PATH=/var/lib/unblak/preview.sqlite UNBLAK_DROP=1 UNBLAK_INVITE=1 UNBLAK_COLLECTION=1; /usr/bin/node server/init-db.mjs'
sudo install -m 0644 deploy/unblak.service deploy/unblak-backup.service deploy/unblak-backup.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now unblak.service
sudo systemctl start unblak-backup.service
sudo systemctl enable --now unblak-backup.timer
sudo systemctl is-active unblak.service unblak-backup.timer
sudo systemctl list-timers unblak-backup.timer
/usr/bin/node deploy/health.mjs
~~~

Retrieve the generated password only in a trusted private session using `sudo cat /etc/unblak/owner`. Save it in a password manager and keep it out of screenshots, chat, and shared logs. Restarting the service signs out existing local admin sessions.

## Visit privately

In a second Windows PowerShell window, with the local preview stopped, run the tunnel and leave it open.

~~~powershell
ssh -o ExitOnForwardFailure=yes -N -L 127.0.0.1:3030:127.0.0.1:3030 USER@VPS_IP
~~~

Open [the dashboard](http://127.0.0.1:3030/admin) and find **Museum → Visitor access**. Check the gate in a private browser window, all 12 exhibits and the eight reserved bays. Save a fictional website draft and record its text. Restart with `sudo systemctl restart unblak`, sign in again and check that draft. Staging keeps demo stock disabled. Close the tunnel with Ctrl+C.

## Backups, recovery and stopping

The timer runs at 21:00 UTC, 02:30 IST the next day. Check `sudo journalctl -u unblak-backup.service -n 20` and free space. Snapshots are unencrypted local SQLite files under /var/lib/unblak-snapshots. No automatic pruning is enabled. If a retention policy is approved, set UNBLAK_KEEP in a backup service override to a count of at least two. Only older matching generated snapshots are pruned after a verified backup. Previous contact details may remain in snapshots. Arrange encrypted off-host storage and alerts before relying on this host.

To rehearse recovery, stop the timer and service and wait for any running backup to finish. Copy a verified snapshot to a fresh file in /var/lib/unblak, owned by unblak with mode 0600. Point both services at that file with matching UNBLAK_DB_PATH overrides using systemctl edit. Restart, run the health check and confirm known records before enabling backups again. Preserve the original database and release. To roll back, stop the services and restore the previous path settings and matching code before restarting.

To stop the rehearsal, run `sudo systemctl disable --now unblak-backup.timer unblak.service`. This leaves data intact.

## Public release remains blocked

The owner sign-in is for a private tunnel. Public access needs a separate production identity setup, TLS, verified domain routing, per-client rate limits, privacy and retention decisions, off-host restore testing, monitoring and device acceptance. Live checkout is disabled.

See the [systemd service credentials reference](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html) for the LoadCredential directive.
