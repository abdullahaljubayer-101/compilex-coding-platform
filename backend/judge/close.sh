#!/bin/sh
# The last step of install.sh: takes away what a program of a visitor could misuse. Runs as root.
set -eu

# A program may write only into its own folder. Anything else could carry data from one test to the next.
find / -xdev \( -path /proc -o -path /sys \) -prune -o \
  \( -type d -o -type f \) -perm -0002 -exec chmod o-w {} +

# Nobody needs to become another user in here. Only the sandbox itself starts the runner with sudo.
# There, `sudo` is a link to a file with another name, so the file behind it must keep its right.
sudo=$(readlink -f "$(command -v sudo || echo /no-sudo)")
find / -xdev \( -path /proc -o -path /sys \) -prune -o \
  -type f -perm /6000 ! -path "$sudo" -exec chmod ug-s {} +
