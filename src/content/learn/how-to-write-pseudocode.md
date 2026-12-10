---
title: "How to Write Pseudocode: 7 Simple Rules"
description: "Seven practical rules for writing clear pseudocode that you and your teacher can read, with a before and after example."
updated: 2026-12-09
order: 2
example: 1
---
Good pseudocode is easy to read and hard to misunderstand. These seven rules cover almost everything you need.

1. **Write one step per line.** A line that does three things hides three possible mistakes.
2. **Use clear keywords.** Stick to words like `INPUT`, `PRINT`, `IF`, `THEN`, `ELSE`, `WHILE`, `FOR` and `RETURN`. Write them in capitals so they stand out from your variable names.
3. **Indent the inside of every block.** Everything inside an `IF` or a loop moves four spaces to the right.
4. **Close every block.** Each `IF` ends with `END IF`, each loop with `END WHILE` or `END FOR`.
5. **Name variables for what they hold.** `total` and `average` explain themselves. `x` and `y` do not.
6. **Write for people, not machines.** Skip semicolons and brackets. If a human can follow it, it is good.
7. **Test it with real numbers.** Pick a sample input, work through it by hand, then run it.

## Before and after

This version is hard to follow:

```text
INPUT a
INPUT b
IF a > b THEN
PRINT a
ELSE
PRINT b
END IF
```

It works, but nothing is indented and the names tell you nothing. Here is the improved version:

```text
INPUT first
INPUT second
IF first > second THEN
    PRINT first
ELSE
    PRINT second
END IF
```

The logic is identical. The second one is faster to read, and a mistake would be easier to spot.

## A common mistake: forgetting to change the loop condition

```text
count = 5
WHILE count > 0
    PRINT count
    count = count - 1
END WHILE
```

The last line inside the loop is what makes it end. Without `count = count - 1` the loop would run forever. When your loop does not stop, check that something inside it changes the condition.

## Check your work by stepping through it

Paper tracing works, but it is slow. Put the program in the editor and use Step mode. The highlighted line shows what runs next, and the variables panel shows what changed. If the result is not what you expected, you can see the exact line where it went wrong.

More practice: [pseudocode examples for beginners](/learn/pseudocode-examples/) or the [30 practice problems](/challenges/).
