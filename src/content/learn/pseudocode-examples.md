---
title: "Pseudocode Examples for Beginners"
description: "Five worked pseudocode examples you can run: add numbers, find the largest, sum a series, check a prime and search a list."
updated: 2026-12-09
order: 3
example: 2
---
These examples start simple and build up. Each one runs in the editor, so copy it in, press Run and then try Step to watch it work.

## 1. Even or odd

```text
INPUT n
IF n MOD 2 = 0 THEN
    PRINT n, "is even"
ELSE
    PRINT n, "is odd"
END IF
```

`MOD` gives the remainder after division. A remainder of 0 when dividing by 2 means the number is even. See the full [even or odd challenge](/challenges/even-or-odd/).

## 2. Largest of three numbers

```text
INPUT a
INPUT b
INPUT c
biggest = a
IF b > biggest THEN
    biggest = b
END IF
IF c > biggest THEN
    biggest = c
END IF
PRINT biggest
```

The idea is to keep the biggest value seen so far and replace it whenever you find a bigger one. This pattern works for any number of values. See [largest of three](/challenges/largest-of-three/).

## 3. Sum of 1 to n

```text
INPUT n
total = 0
FOR i FROM 1 TO n
    total = total + i
END FOR
PRINT total
```

A running total starts at zero and grows on every pass through the loop. This is the same pattern behind averages, counters and many other programs. See [sum to n](/challenges/sum-to-n/).

## 4. Prime number check

```text
INPUT n
factors = 0
FOR i FROM 1 TO n
    IF n MOD i = 0 THEN
        factors = factors + 1
    END IF
END FOR
IF factors = 2 THEN
    PRINT "PRIME"
ELSE
    PRINT "NOT PRIME"
END IF
```

A prime number has exactly two factors: 1 and itself. The loop counts how many numbers divide `n` exactly. This version is simple rather than fast, which is the right trade for learning. See [prime check](/challenges/prime-check/).

## 5. Linear search in a list

```text
numbers = [4, 8, 15, 16, 23, 42]
INPUT target
position = -1
FOR i FROM 0 TO LENGTH(numbers) - 1
    IF numbers[i] = target THEN
        position = i
    END IF
END FOR
PRINT position
```

List positions start at 0. The program prints the position of the target, or `-1` when it is not in the list. Try it with 15, then with 99.

## What to try next

Change a number in each example and predict the output before you run it. Then work through the [30 practice problems](/challenges/), which check your answers automatically.
