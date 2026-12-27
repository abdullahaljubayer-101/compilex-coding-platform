#!/bin/sh
# Turns a fresh Ubuntu 26.04 into the machine of the judge. Runs as root, in the Dockerfile and in the sandbox
# whose snapshot the live site uses. The runner script is copied to /opt/judge/runner afterwards.
set -eu

export DEBIAN_FRONTEND=noninteractive
apt-get update --quiet
apt-get install --quiet --yes --no-install-recommends \
  python3 nodejs gcc g++ libc6-dev openjdk-25-jdk-headless
apt-get clean
rm -rf /var/lib/apt/lists/*

# Most C++ programs include this header. Reading a prepared version takes a fifth of the time.
mkdir -p /opt/judge/include/bits
echo '#include <bits/stdc++.h>' > /tmp/all.h
g++ -std=gnu++20 -O2 -x c++-header /tmp/all.h -o /opt/judge/include/bits/stdc++.h.gch
rm /tmp/all.h

# The same idea for the Java compiler, which otherwise spends most of its time on starting itself.
mkdir /tmp/warm-up
echo 'import java.util.*; class Main { public static void main(String[] a) { System.out.println(new Scanner(System.in).hasNext()); } }' \
  > /tmp/warm-up/Main.java
(
  cd /tmp/warm-up
  javac -J-XX:ArchiveClassesAtExit=/opt/judge/javac.jsa -J-XX:+UseSerialGC -proc:none Main.java
  java -XX:ArchiveClassesAtExit=/opt/judge/java.jsa -XX:+UseSerialGC -cp . Main < /dev/null
)
rm -rf /tmp/warm-up

chown -R root:root /opt/judge
chmod -R a+rX,go-w /opt/judge

# A program may write only into its own folder. Anything else could carry data from one test to the next.
find / -xdev \( -path /proc -o -path /sys \) -prune -o \
  \( -type d -o -type f \) -perm -0002 -exec chmod o-w {} +
# Nobody needs to become another user in here.
find / -xdev \( -path /proc -o -path /sys \) -prune -o -type f -perm /6000 ! -name sudo -exec chmod ug-s {} +
