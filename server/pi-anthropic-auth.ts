import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, isAbsolute } from 'node:path'
import {
  discoverAndLoadExtensions,
  getAgentDir,
  type ModelRuntime,
} from '@earendil-works/pi-coding-agent'
import { useProjectSetup } from '../lib/project-setup.ts'

const name = '@gotgenes/pi-anthropic-auth'

export async function loadAnthropicAuth(
  runtime: ModelRuntime,
  packages: unknown[],
  cwd: string,
  userHome: string,
) {
  const source = packages.find(
    (p): p is string =>
      typeof p === 'string' &&
      (p === `npm:${name}` ||
        p.startsWith(`npm:${name}@`) ||
        (isAbsolute(p) &&
          basename(dirname(p)) === '@gotgenes' &&
          basename(p) === 'pi-anthropic-auth')),
  )
  if (!source) return
  const path = isAbsolute(source) ? source : join(getAgentDir(), 'npm', 'node_modules', name)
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
