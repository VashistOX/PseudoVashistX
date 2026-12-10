---
title: "OOP in Pseudocode: Classes, Objects and Inheritance"
description: "Learn object-oriented pseudocode with runnable examples: classes, objects, SELF, methods, inheritance with EXTENDS and SUPER, and a linked list."
updated: 2026-12-10
order: 5
example: 3
---
Object-oriented programming (OOP) groups data and the actions on that data into one unit. In pseudocode you write that unit as a class, and each thing you create from it is an object. Pseudo VashistX runs all the examples below.

## Class and object

A class is a blueprint. An object is one thing built from it. Every object keeps its own copy of the data, which are called fields.

```text
CLASS Student
    FUNCTION init(name, marks)
        SELF.name = name
        SELF.marks = marks
    END FUNCTION

    FUNCTION grade()
        IF SELF.marks >= 40 THEN
            RETURN "Pass"
        END IF
        RETURN "Fail"
    END FUNCTION
END CLASS

ravi = NEW Student("Ravi", 72)
asha = NEW Student("Asha", 35)
PRINT ravi.name, ravi.grade()
PRINT asha.name, asha.grade()
```

- `CLASS Name` ... `END CLASS` defines the blueprint. Only FUNCTION definitions go inside it.
- `init` is the constructor. It runs when you write `NEW Student(...)`.
- `SELF` means the object the method was called on. `SELF.marks` is that object's marks.
- `ravi.grade()` calls a method on one object. `ravi.name` reads a field.

## Inheritance

A child class gets everything its parent has. Write `EXTENDS` to set the parent. A method with the same name in the child replaces the parent's version. `SUPER` calls the parent's version.

```text
CLASS Animal
    FUNCTION init(name)
        SELF.name = name
    END FUNCTION

    FUNCTION speak()
        RETURN SELF.name + " makes a sound"
    END FUNCTION
END CLASS

CLASS Dog EXTENDS Animal
    FUNCTION init(name)
        SUPER.init(name)
        SELF.tricks = 0
    END FUNCTION

    FUNCTION speak()
        RETURN SELF.name + " says Woof"
    END FUNCTION
END CLASS

a = NEW Animal("Cow")
d = NEW Dog("Bruno")
PRINT a.speak()
PRINT d.speak()
```

## Objects that point to objects

A field can hold another object. `NOTHING` means no object, so you can mark the end of a chain. This is how a linked list works.

```text
CLASS Node
    FUNCTION init(value, next)
        SELF.value = value
        SELF.next = next
    END FUNCTION
END CLASS

head = NEW Node(1, NEW Node(2, NEW Node(3, NOTHING)))
cur = head
WHILE cur != NOTHING
    PRINT cur.value
    cur = cur.next
END WHILE
```

## Watch it in Step mode

Press Step in the editor. Inside a method, the variables panel shows `SELF` with all its fields, so you can see exactly when a field changes.

## Common mistakes

- Using a field before setting it. Set every field in `init`.
- Forgetting `SELF.` in front of a field name inside a method.
- Calling a method on `NOTHING`. Check `IF cur != NOTHING THEN` first.
- Writing `SELF = ...`. SELF cannot be changed.

Ready to practise? The challenges page has five OOP problems at the end, from a Rectangle class to a linked list.
