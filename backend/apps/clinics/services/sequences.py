"""Race-safe allocation of sequential document numbers."""

from django.db import IntegrityError, transaction

from apps.clinics.models import NumberSequence


def allocate_number(clinic, key, *, start=0, attempts=5):
    """Return the next integer for ``(clinic, key)``.

    The sequence row is locked with ``SELECT ... FOR UPDATE`` so concurrent
    requests cannot read the same value. If two requests race to create the
    row, the unique constraint makes the loser retry against the winner's
    committed value. ``start`` seeds a new row from existing legacy records.
    """
    start = max(int(start or 0), 0)

    for attempt in range(attempts):
        try:
            with transaction.atomic():
                sequence = (
                    NumberSequence.objects.select_for_update()
                    .filter(clinic=clinic, key=key)
                    .first()
                )
                if sequence is None:
                    sequence = NumberSequence(
                        clinic=clinic,
                        key=key,
                        last_value=start + 1,
                    )
                    sequence.save(force_insert=True)
                    return sequence.last_value

                sequence.last_value = max(sequence.last_value, start) + 1
                sequence.save(update_fields=["last_value", "updated_at"])
                return sequence.last_value
        except IntegrityError:
            if attempt == attempts - 1:
                raise

    raise RuntimeError("Could not allocate a document number.")
