import { describe, it, expect } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ExpressionInput from './ExpressionInput';

const Harness = () => {
  const [value, setValue] = useState('');
  return <ExpressionInput value={value} onChange={setValue} />;
};

const input = () => screen.getByLabelText('Math expression input');

describe('ExpressionInput', () => {
  it('accepts digits, operators and parentheses', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(input(), '(1+2)*3-4/5');
    expect(input()).toHaveValue('(1+2)*3-4/5');
  });

  it('blocks letters and other symbols typed on the keyboard', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(input(), '2a^3!x.%');
    expect(input()).toHaveValue('23');
  });

  it('supports backspace', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(input(), '12{Backspace}');
    expect(input()).toHaveValue('1');
  });

  // Known gap (docs/PROJECT.md → Known issues): the filter only runs on keydown,
  // so pasted text skips it.
  it.fails('rejects pasted characters the keyboard filter would block', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(input());
    await user.paste('3!+2.4^2');
    expect(input()).toHaveValue('3+242');
  });
});
