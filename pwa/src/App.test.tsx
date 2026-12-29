import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { App } from './App';

it('a página inicial mostra o nome Ninho', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Ninho' })).toBeTruthy();
});
