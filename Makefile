NPM ?= npm

.PHONY: audit
audit:
	$(NPM) run audit

.PHONY: build
build:
	$(NPM) run build
