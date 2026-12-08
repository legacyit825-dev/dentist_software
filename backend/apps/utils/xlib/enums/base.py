"""Base enum with helpers shared by every domain enum."""

from enum import Enum


class BaseEnum(str, Enum):
    @classmethod
    def items(cls):
        return [
            (member.value, member.name.replace("_", " ").title())
            for member in cls
        ]

    @classmethod
    def values(cls):
        return [member.value for member in cls]
