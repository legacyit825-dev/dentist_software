"""Unique slug generation shared across apps."""

from django.utils.text import slugify


def unique_slugify(instance, value, slug_field="slug", scope=None):
    """Populate ``slug_field`` on ``instance`` with a value unique within scope.

    ``scope`` is an optional dict of extra filters (e.g. {"clinic": clinic})
    used for per-clinic uniqueness. Soft-deleted rows are included so a slug is
    never reused by a live row.
    """
    base = slugify(value) or "item"
    model = instance.__class__
    manager = getattr(model, "all_objects", model.objects)

    def taken(candidate):
        qs = manager.filter(**{slug_field: candidate})
        if scope:
            qs = qs.filter(**scope)
        if instance.pk:
            qs = qs.exclude(pk=instance.pk)
        return qs.exists()

    slug = base
    counter = 2
    while taken(slug):
        slug = f"{base}-{counter}"
        counter += 1

    setattr(instance, slug_field, slug)
    return slug
