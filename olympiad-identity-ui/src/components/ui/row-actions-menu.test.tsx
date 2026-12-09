import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { RowActionsMenu } from './row-actions-menu'

afterEach(cleanup)

describe('RowActionsMenu', () => {
  it('opens and runs Activate when the item is clicked', async () => {
    const onAction = vi.fn()
    render(<RowActionsMenu id={7} status="DRAFT" type="program" onAction={onAction} />)
    await userEvent.click(screen.getByRole('button', { name: /more actions/i }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Activate Program' }))
    expect(onAction).toHaveBeenCalledWith('activate', 7)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('runs Delete and hides Activate for ACTIVE rows', async () => {
    const onAction = vi.fn()
    render(<RowActionsMenu id={3} status="ACTIVE" type="grade" onAction={onAction} />)
    await userEvent.click(screen.getByRole('button', { name: /more actions/i }))
    expect(screen.queryByText('Activate Grade')).toBeNull()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete Grade' }))
    expect(onAction).toHaveBeenCalledWith('delete', 3)
  })

  it('closes on outside click and Escape', async () => {
    render(<RowActionsMenu id={1} status="DRAFT" type="subject" onAction={() => {}} />)
    const trigger = screen.getByRole('button', { name: /more actions/i })
    await userEvent.click(trigger)
    expect(screen.getByRole('menu')).toBeTruthy()
    await userEvent.click(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
    await userEvent.click(trigger)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
