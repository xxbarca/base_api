#!/usr/bin/env sh
set -eu

name="${1:?用法: pnpm migration:generate <MigrationName>}"
dir="src/database/migrations"

mkdir -p "$dir"

NODE_OPTIONS="-r tsconfig-paths/register" exec typeorm-ts-node-commonjs \
  -d src/database/data-source.ts \
  migration:generate "$dir/$name"
