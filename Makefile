# Development helpers (see ~/.claude/skills/dev-skills).
.PHONY: dev stop tail-log artifact

dev: node_modules
	@mkdir -p logs
	@if curl -s -o /dev/null http://127.0.0.1:5180/; then echo "vite already running at http://127.0.0.1:5180"; \
	else (nohup pnpm exec vite > logs/vite.log 2>&1 &) ; sleep 2; echo "vite started: http://127.0.0.1:5180 (server log: logs/vite.log, browser console: logs/browser.log)"; fi

stop:
	@pid=$$(ss -ltnp 2>/dev/null | awk '/127.0.0.1:5180 /{match($$0,/pid=[0-9]+/); print substr($$0,RSTART+4,RLENGTH-4)}'); if [ -n "$$pid" ]; then kill $$pid && echo "stopped vite (pid $$pid)"; else echo "vite not running on 5180"; fi

tail-log:
	@echo "--- logs/vite.log ---"; tail -n 30 logs/vite.log 2>/dev/null; echo; echo "--- logs/browser.log (last 100 lines) ---"; tail -n 100 logs/browser.log 2>/dev/null

artifact:
	@./scripts/make-artifact.sh

node_modules: package.json
	pnpm install
	@touch node_modules
