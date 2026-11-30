import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { discoverAndLoadExtensions, type ModelRuntime } from '@earendil-works/pi-coding-agent'
import { useProjectSetup } from '../lib/project-setup.ts'
import { piPackage } from './pi-packages.ts'

const name = '@gotgenes/pi-anthropic-auth'

export async function loadAnthropicAuth(
  runtime: ModelRuntime,
  packages: readonly unknown[],
  cwd: string,
  userHome: string,
) {
  const path = piPackage(packages, name)
  if (!path) return
  const empty = await mkdtemp(join(tmpdir(), 'ultimate-pi-auth-'))
  try {
    const loaded = await discoverAndLoadExtensions([path], empty, empty)
    const ext = loaded.extensions[0]
    if (!ext || loaded.errors.length)
      throw new Error(`Cannot load ${name}: ${JSON.stringify(loaded.errors)}`)
    for (const start of ext.handlers.get('session_start') ?? []) {
      await start(
        { type: 'session_start' },
        { cwd, hasUI: false, isProjectTrusted: () => useProjectSetup(cwd, userHome) },
      )
    }
    for (const { name: provider, config } of loaded.runtime.pendingProviderRegistrations)
      runtime.registerProvider(provider, config)
  } finally {
    await rm(empty, { recursive: true, force: true })
  }
}
