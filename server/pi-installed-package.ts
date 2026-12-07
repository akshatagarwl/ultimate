import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { PackageManager } from '@earendil-works/pi-coding-agent'

export type PiConfiguredPackages = ReturnType<PackageManager['listConfiguredPackages']>

const nameAt = (root: string) => {
  try {
    return (JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { name?: unknown }).name
  } catch {
    return undefined
  }
}

export const installedPiPackage = (packages: PiConfiguredPackages, name: string) =>
  packages.find((pkg) => pkg.installedPath && nameAt(pkg.installedPath) === name)?.installedPath
