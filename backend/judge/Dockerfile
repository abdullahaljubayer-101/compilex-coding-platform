# The machine that runs code from visitors on a computer and in CI. The live site uses the same recipe in a sandbox.
FROM ubuntu:26.04
COPY install.sh /tmp/install.sh
RUN sh /tmp/install.sh && rm /tmp/install.sh
COPY runner /opt/judge/runner
RUN chmod -R a+rX,go-w /opt/judge
ENTRYPOINT ["python3", "-I", "/opt/judge/runner"]
