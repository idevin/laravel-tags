import { useState, type FormEvent } from 'react';
import { ApiError } from '../api';
import { slugify } from '../lib/gems';
import type { Tag, TagInput } from '../types';
import Button from './Button';
import Modal from './Modal';

interface Props {
    tag: Tag | null;
    locales: string[];
    types: string[];
    nextOrder: number;
    onSave: (input: TagInput) => Promise<void>;
    onDelete?: (tag: Tag) => Promise<void>;
    onClose: () => void;
}

export default function TagModal({ tag, locales, types, nextOrder, onSave, onDelete, onClose }: Props) {
    const primary = locales[0] ?? 'en';
    const [locale, setLocale] = useState(primary);
    const [names, setNames] = useState<Record<string, string>>(() => ({ ...(tag?.translations.name ?? {}) }));
    const [type, setType] = useState(tag?.type ?? '');
    const [order, setOrder] = useState<string>(tag ? String(tag.order_column ?? '') : String(nextOrder));
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const trimmed: Record<string, string> = {};
        for (const code of locales) {
            const value = (names[code] ?? '').trim();
            if (value) {
                trimmed[code] = value;
            }
        }
        if (!trimmed[primary]) {
            setLocale(primary);
            setErrors({ ['name.' + primary]: 'The ' + primary.toUpperCase() + ' name is required.' });

            return;
        }
        setBusy(true);
        setErrors({});
        try {
            await onSave({ name: trimmed, type: type.trim() || null, order_column: order === '' ? null : Number(order) });
        } catch (error) {
            if (error instanceof ApiError && error.status === 422) {
                const flat: Record<string, string> = {};
                for (const [field, messages] of Object.entries(error.errors)) {
                    flat[field] = messages[0];
                }
                setErrors(flat);
            } else {
                setErrors({ form: error instanceof Error ? error.message : 'Something went wrong.' });
            }
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        if (!tag || !onDelete) {
            return;
        }
        if (!confirmDelete) {
            setConfirmDelete(true);

            return;
        }
        setBusy(true);
        try {
            await onDelete(tag);
        } finally {
            setBusy(false);
        }
    };

    const nameError = errors['name.' + locale] ?? (locale === primary ? errors.name : undefined);

    return (
        <Modal
            title={tag ? 'Edit tag' : 'New tag'}
            subtitle={tag ? tag.name + ' · ID #' + tag.id + ' · used by ' + tag.taggables_count + ' items' : 'Create a tag with translations'}
            onClose={onClose}
        >
            <form onSubmit={submit} noValidate>
                <label htmlFor="tag-name">Name</label>
                <div className="tabs" role="tablist" aria-label="Translations">
                    {locales.map((code) => (
                        <button
                            key={code}
                            type="button"
                            role="tab"
                            aria-selected={code === locale}
                            className={(code === locale ? 'is-active ' : '') + (names[code]?.trim() ? 'has-value' : '')}
                            onClick={() => setLocale(code)}
                        >
                            {code.toUpperCase()}
                        </button>
                    ))}
                </div>
                <input
                    id="tag-name"
                    className={'input' + (nameError ? ' has-error' : '')}
                    value={names[locale] ?? ''}
                    maxLength={100}
                    autoFocus
                    placeholder={locale === primary ? 'e.g. Laravel Packages' : 'Optional ' + locale.toUpperCase() + ' translation'}
                    onChange={(event) => setNames({ ...names, [locale]: event.target.value })}
                />
                {nameError && <p className="field-error">{nameError}</p>}

                <label htmlFor="tag-slug">Slug (auto)</label>
                <input id="tag-slug" className="input" value={slugify(names[locale] ?? '')} readOnly tabIndex={-1} />

                <div className="row2">
                    <div>
                        <label htmlFor="tag-type">Type</label>
                        <input id="tag-type" className={'input' + (errors.type ? ' has-error' : '')} list="tag-types" value={type} maxLength={50} placeholder="none" onChange={(event) => setType(event.target.value)} />
                        <datalist id="tag-types">
                            {types.map((t) => (
                                <option key={t} value={t} />
                            ))}
                        </datalist>
                        {errors.type && <p className="field-error">{errors.type}</p>}
                    </div>
                    <div>
                        <label htmlFor="tag-order">Order column</label>
                        <input id="tag-order" className={'input' + (errors.order_column ? ' has-error' : '')} type="number" min={0} value={order} onChange={(event) => setOrder(event.target.value)} />
                        {errors.order_column && <p className="field-error">{errors.order_column}</p>}
                    </div>
                </div>

                {errors.form && <p className="field-error">{errors.form}</p>}

                <div className="modal__footer">
                    <Button type="submit" variant="primary" disabled={busy}>
                        {tag ? 'Save changes' : 'Create tag'}
                    </Button>
                    <Button onClick={onClose}>Cancel</Button>
                    <span className="spacer" />
                    {tag && onDelete && (
                        <Button variant="danger" onClick={remove} disabled={busy}>
                            {confirmDelete ? 'Confirm delete' : 'Delete'}
                        </Button>
                    )}
                </div>
            </form>
        </Modal>
    );
}
