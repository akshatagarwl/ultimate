import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { HarnessOptions } from '@earendil-works/pi-durable'
import { installedPiPackage, type PiConfiguredPackages } from './pi-installed-package.ts'

export interface PiOpenTelemetry {
  readonly context: NonNullable<HarnessOptions['telemetry']>
  close(): Promise<void>
}

type StartHostTelemetry = (service: { name: string }) => Promise<PiOpenTelemetry | undefined>

const NAME = 'pi-opentelemetry'

const resolveOwnExport = (root: string, subpath: string) =>
  createRequire(join(root, 'package.json')).resolve(`${NAME}/${subpath}`)

export async function startPiOpenTelemetry(
  piConfiguredPackages: PiConfiguredPackages,
): Promise<PiOpenTelemetry | undefined> {
  const root = installedPiPackage(piConfiguredPackages, NAME)
  if (!root) {
    const notInstalled = piConfiguredPackages.find(
      (pkg) =>
        !pkg.installedPath &&
        (pkg.source === `npm:${NAME}` || pkg.source.startsWith(`npm:${NAME}@`)),
    )
    if (notInstalled)
      throw new Error(
        `${notInstalled.source} is not installed; run pi install ${notInstalled.source}`,
      )
    return undefined
  }
  const entry = resolveOwnExport(root, 'host')
  const host: { startHostTelemetry: StartHostTelemetry } = await import(pathToFileURL(entry).href)
  return host.startHostTelemetry({ name: 'ultimate' })
}
