import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api';
import { makeTag } from '../test/fixtures';
import TagModal from './TagModal';

const base = { locales: ['en', 'de', 'fr'], types: ['topic', 'color'], nextOrder: 13, onClose: () => undefined };

describe('TagModal', () => {
    it('creates a tag with translations from every locale tab', async () => {
        const onSave = vi.fn().mockResolvedValue(undefined);
        render(<TagModal {...base} tag={null} onSave={onSave} />);

        await userEvent.type(screen.getByLabelText('Name'), 'Design Systems');
        expect(screen.getByLabelText('Slug (auto)')).toHaveValue('design-systems');
        await userEvent.click(screen.getByRole('tab', { name: 'DE' }));
        await userEvent.type(screen.getByLabelText('Name'), 'Designsysteme');
        await userEvent.type(screen.getByLabelText('Type'), 'topic');
        await userEvent.click(screen.getByRole('button', { name: 'Create tag' }));

        expect(onSave).toHaveBeenCalledWith({ name: { en: 'Design Systems', de: 'Designsysteme' }, type: 'topic', order_column: 13 });
    });

    it('requires the primary locale name', async () => {
        const onSave = vi.fn();
        render(<TagModal {...base} tag={null} onSave={onSave} />);

        await userEvent.click(screen.getByRole('button', { name: 'Create tag' }));

        expect(onSave).not.toHaveBeenCalled();
        expect(screen.getByText('The EN name is required.')).toBeInTheDocument();
    });

    it('shows server validation errors', async () => {
        const onSave = vi.fn().mockRejectedValue(new ApiError(422, 'Invalid', { 'name.en': ['A tag with this name and type already exists.'] }));
        render(<TagModal {...base} tag={makeTag()} onSave={onSave} />);

        await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

        expect(await screen.findByText('A tag with this name and type already exists.')).toBeInTheDocument();
    });

    it('asks for confirmation before deleting', async () => {
        const onDelete = vi.fn().mockResolvedValue(undefined);
        const tag = makeTag();
        render(<TagModal {...base} tag={tag} onSave={vi.fn()} onDelete={onDelete} />);

        await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
        expect(onDelete).not.toHaveBeenCalled();
        await userEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
        expect(onDelete).toHaveBeenCalledWith(tag);
    });

    it('closes on Escape', async () => {
        const onClose = vi.fn();
        render(<TagModal {...base} tag={null} onSave={vi.fn()} onClose={onClose} />);

        await userEvent.keyboard('{Escape}');

        expect(onClose).toHaveBeenCalled();
    });
});
