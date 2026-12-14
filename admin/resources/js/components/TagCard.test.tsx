import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeTag } from '../test/fixtures';
import TagCard from './TagCard';

describe('TagCard', () => {
    it('shows the tag details', () => {
        render(<TagCard tag={makeTag()} onEdit={() => undefined} />);

        expect(screen.getByRole('heading', { name: 'Laravel' })).toBeInTheDocument();
        expect(screen.getByText('/laravel')).toBeInTheDocument();
        expect(screen.getByText('topic')).toBeInTheDocument();
        expect(screen.getByText('128')).toBeInTheDocument();
        expect(screen.getByText('EN')).toBeInTheDocument();
        expect(screen.getByText('DE')).toBeInTheDocument();
    });

    it('renders hostile names as plain text', () => {
        const { container } = render(<TagCard tag={makeTag({ name: '<img src=x onerror=alert(1)>' })} onEdit={() => undefined} />);

        expect(screen.getByRole('heading')).toHaveTextContent('<img src=x onerror=alert(1)>');
        expect(container.querySelector('img')).toBeNull();
    });

    it('calls onEdit from the edit button', async () => {
        const onEdit = vi.fn();
        const tag = makeTag();
        render(<TagCard tag={tag} onEdit={onEdit} />);

        await userEvent.click(screen.getByRole('button', { name: 'Edit Laravel' }));

        expect(onEdit).toHaveBeenCalledWith(tag);
    });
});
