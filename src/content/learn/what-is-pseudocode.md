---
title: "What Is Pseudocode? A Beginner's Guide"
description: "Pseudocode describes the steps of a program in plain, structured language. Learn what it is, why programmers use it and how to read it."
updated: 2026-12-09
order: 1
example: 1
---
Pseudocode is a way of writing the steps of a program in plain, structured language. It looks a little like code, but no computer needs to understand it. A person does.

You use it to work out the logic of a solution first, so that the real code becomes a translation job instead of a puzzle.

## A first example

Here is a program that decides whether a student passes:

```text
INPUT marks
IF marks >= 40 THEN
    PRINT "PASS"
ELSE
    PRINT "FAIL"
END IF
```

You can read it aloud: take the marks, and if they are 40 or more, say pass, otherwise say fail. That is the whole idea of pseudocode. The steps are clear and the order is clear.

## Why use pseudocode

- **It separates thinking from typing.** You decide what the program should do before you fight with brackets and semicolons.
- **It works in any language.** The same pseudocode can become Python, Java or C.
- **It is easy to check.** You can walk through it on paper with sample values and spot mistakes early.
- **It is how many exams ask you to answer.** Boards and universities often ask for algorithms in pseudocode.

## Pseudocode is not one fixed language

There is no single official pseudocode. Textbooks, exam boards and companies each use slightly different keywords. What stays the same is the shape: sequence, decisions (`IF`), and repetition (`WHILE`, `FOR`).

When you write for an exam, copy the style your syllabus uses. When you write for yourself, pick a style and stay consistent.

## The three building blocks

Almost every program is built from three things:

1. **Sequence**: do one step after another.
2. **Selection**: choose between paths with `IF`.
3. **Iteration**: repeat steps with a loop.

```text
total = 0
FOR i FROM 1 TO 5
    total = total + i
END FOR
PRINT total
```

This program uses all three: it runs in order, it repeats the addition five times, and the last line prints the answer.

## How to get better at it

Reading is not enough. Run your pseudocode, change a value and see what happens. In the editor you can press Step to watch each line run and see the variables change. That is the fastest way to build a feel for how logic behaves.

When you are ready, read [how to write pseudocode](/learn/how-to-write-pseudocode/) or try some [worked examples](/learn/pseudocode-examples/).
