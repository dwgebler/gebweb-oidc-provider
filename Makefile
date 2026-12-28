# Gebweb and the other packages are expected beside this checkout, or name them:
#   make GEBWEB=/path/to/gebweb GEBAUTH=/path/to/geblang-auth GEBOIDC=/path/to/geblang-oidc-provider
GEBWEB ?= ../gebweb
GEBAUTH ?= ../geblang-auth
GEBOIDC ?= ../geblang-oidc-provider
export GEBLANG_PATH := $(abspath $(GEBWEB)):$(abspath $(GEBAUTH)):$(abspath $(GEBOIDC))

KEYCLOAK ?= quay.io/keycloak/keycloak:26.8.4
# An address of this machine that containers can reach.
HOST_ADDRESS ?= $(firstword $(shell hostname -I 2>/dev/null) host.docker.internal)
REALM := http://127.0.0.1:18080/realms/provider-interop

.PHONY: all check test fmt e2e interop

all: check test

check:
	geblang check --strict src
	geblang check --strict tests

test:
	geblang test tests
	geblang test --runtime evaluator tests

fmt:
	geblang fmt src/*.gb tests/*.gb examples/demo/src/*.gb

# Both need Node and Playwright.
e2e: export GEBLANG_PATH := $(GEBLANG_PATH):$(CURDIR)
e2e:
	cd examples/demo; \
	geblang src/demo.gb & demo=$$!; sleep 4; \
	geblang src/shop.gb & shop=$$!; sleep 3; \
	node e2e/shop.mjs; code=$$?; kill $$demo $$shop; exit $$code

# Keycloak, in Docker, signs users in through the demo.
interop: export GEBLANG_PATH := $(GEBLANG_PATH):$(CURDIR)
interop:
	docker run -d --rm --name gebweb-oidc-provider-keycloak -p 127.0.0.1:18080:8080 \
		-e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
		$(KEYCLOAK) start-dev
	for i in $$(seq 90); do curl -sf -o /dev/null http://127.0.0.1:18080/realms/master && break; sleep 1; done
	cd examples/demo; \
	export PORT=18098 LISTEN=0.0.0.0 KEYCLOAK_BROKER=$(REALM)/broker/demo; \
	export KEYCLOAK_LOGOUT=$(REALM)/protocol/openid-connect/logout/backchannel-logout; \
	geblang src/demo.gb & demo=$$!; sleep 4; \
	node e2e/keycloak.mjs http://127.0.0.1:18080 $(HOST_ADDRESS) 18098; code=$$?; \
	kill $$demo; docker stop gebweb-oidc-provider-keycloak; exit $$code
