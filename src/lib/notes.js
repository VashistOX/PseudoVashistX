// One verified solution and one idea per challenge, in the same order as CHALLENGES.
export const SOLUTIONS = [
`INPUT a
INPUT b
PRINT a + b`,
`INPUT n
PRINT n * n`,
`INPUT n
IF n MOD 2 = 0 THEN
    PRINT "EVEN"
ELSE
    PRINT "ODD"
END IF`,
`INPUT n
IF n > 0 THEN
    PRINT "POSITIVE"
ELSE IF n < 0 THEN
    PRINT "NEGATIVE"
ELSE
    PRINT "ZERO"
END IF`,
`INPUT a
INPUT b
IF a > b THEN
    PRINT a
ELSE
    PRINT b
END IF`,
`INPUT a
INPUT b
INPUT c
biggest = a
IF b > biggest THEN
    biggest = b
END IF
IF c > biggest THEN
    biggest = c
END IF
PRINT biggest`,
`INPUT n
IF n < 0 THEN
    PRINT -n
ELSE
    PRINT n
END IF`,
`INPUT year
IF year MOD 400 = 0 OR (year MOD 4 = 0 AND year MOD 100 != 0) THEN
    PRINT "YES"
ELSE
    PRINT "NO"
END IF`,
`INPUT marks
IF marks >= 40 THEN
    PRINT "PASS"
ELSE
    PRINT "FAIL"
END IF`,
`INPUT n
FOR i FROM 1 TO n
    PRINT i
END FOR`,
`INPUT n
FOR i FROM n TO 1 STEP -1
    PRINT i
END FOR`,
`INPUT n
total = 0
FOR i FROM 1 TO n
    total = total + i
END FOR
PRINT total`,
`INPUT n
FOR i FROM 1 TO 5
    PRINT n * i
END FOR`,
`INPUT n
result = 1
FOR i FROM 1 TO n
    result = result * i
END FOR
PRINT result`,
`INPUT a
INPUT b
result = 1
FOR i FROM 1 TO b
    result = result * a
END FOR
PRINT result`,
`INPUT n
digits = 0
WHILE n > 0
    digits = digits + 1
    n = n DIV 10
END WHILE
PRINT digits`,
`INPUT n
total = 0
WHILE n > 0
    total = total + n MOD 10
    n = n DIV 10
END WHILE
PRINT total`,
`INPUT n
reversed = 0
WHILE n > 0
    reversed = reversed * 10 + n MOD 10
    n = n DIV 10
END WHILE
PRINT reversed`,
`INPUT n
original = n
reversed = 0
WHILE n > 0
    reversed = reversed * 10 + n MOD 10
    n = n DIV 10
END WHILE
IF reversed = original THEN
    PRINT "YES"
ELSE
    PRINT "NO"
END IF`,
`INPUT n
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
END IF`,
`INPUT n
factors = 0
FOR i FROM 1 TO n
    IF n MOD i = 0 THEN
        factors = factors + 1
    END IF
END FOR
PRINT factors`,
`INPUT a
INPUT b
WHILE b != 0
    remainder = a MOD b
    a = b
    b = remainder
END WHILE
PRINT a`,
`INPUT a
INPUT b
x = a
y = b
WHILE b != 0
    remainder = a MOD b
    a = b
    b = remainder
END WHILE
PRINT x * y DIV a`,
`INPUT n
previous = 1
current = 1
FOR i FROM 3 TO n
    next = previous + current
    previous = current
    current = next
END FOR
PRINT current`,
`INPUT n
total = 0
FOR i FROM 1 TO n
    INPUT x
    total = total + x
END FOR
PRINT total`,
`INPUT n
INPUT best
FOR i FROM 2 TO n
    INPUT x
    IF x > best THEN
        best = x
    END IF
END FOR
PRINT best`,
`INPUT n
evens = 0
FOR i FROM 1 TO n
    INPUT x
    IF x MOD 2 = 0 THEN
        evens = evens + 1
    END IF
END FOR
PRINT evens`,
`INPUT target
INPUT n
position = -1
FOR i FROM 0 TO n - 1
    INPUT x
    IF x = target AND position = -1 THEN
        position = i
    END IF
END FOR
PRINT position`,
`INPUT a
INPUT b
INPUT c
low = MIN(a, b, c)
high = MAX(a, b, c)
PRINT low
PRINT a + b + c - low - high
PRINT high`,
`INPUT n
binary = 0
place = 1
WHILE n > 0
    binary = binary + (n MOD 2) * place
    place = place * 10
    n = n DIV 2
END WHILE
PRINT binary`,
`CLASS Rectangle
    FUNCTION init(w, h)
        SELF.w = w
        SELF.h = h
    END FUNCTION

    FUNCTION area()
        RETURN SELF.w * SELF.h
    END FUNCTION
END CLASS

INPUT w
INPUT h
r = NEW Rectangle(w, h)
PRINT r.area()`,
`CLASS Account
    FUNCTION init(balance)
        SELF.balance = balance
    END FUNCTION

    FUNCTION deposit(x)
        SELF.balance = SELF.balance + x
    END FUNCTION

    FUNCTION withdraw(x)
        IF x <= SELF.balance THEN
            SELF.balance = SELF.balance - x
        END IF
    END FUNCTION
END CLASS

INPUT start
INPUT d
INPUT w
acc = NEW Account(start)
acc.deposit(d)
acc.withdraw(w)
PRINT acc.balance`,
`CLASS Counter
    FUNCTION init()
        SELF.value = 0
    END FUNCTION

    FUNCTION increment()
        SELF.value = SELF.value + 1
    END FUNCTION
END CLASS

INPUT n
a = NEW Counter()
b = NEW Counter()
FOR i FROM 1 TO n
    a.increment()
END FOR
b.increment()
PRINT a.value
PRINT b.value`,
`CLASS Animal
    FUNCTION speak()
        RETURN "..."
    END FUNCTION
END CLASS

CLASS Dog EXTENDS Animal
    FUNCTION speak()
        RETURN "Woof"
    END FUNCTION
END CLASS

a = NEW Animal()
d = NEW Dog()
PRINT a.speak()
PRINT d.speak()`,
`CLASS Node
    FUNCTION init(value, next)
        SELF.value = value
        SELF.next = next
    END FUNCTION
END CLASS

INPUT n
head = NOTHING
FOR i FROM 1 TO n
    INPUT x
    head = NEW Node(x, head)
END FOR

cur = head
WHILE cur != NOTHING
    PRINT cur.value
    cur = cur.next
END WHILE`,
];

export const IDEAS = [
  "INPUT reads one value at a time. Read a, then b, then print a + b.",
  "Multiply the number by itself. The result is never negative, even when n is.",
  "A number is even when dividing it by 2 leaves no remainder. MOD gives you that remainder.",
  "Check the cases in order: above zero, below zero, and otherwise it must be zero.",
  "Compare the two numbers once. When they are equal, either one is the answer.",
  "Keep the biggest value seen so far and replace it whenever a bigger one appears.",
  "If n is below zero, print its opposite. Otherwise print it as it is.",
  "A year is a leap year if it divides by 400, or divides by 4 but not by 100.",
  "One comparison decides it: marks of 40 or more pass.",
  "A FOR loop from 1 to n does the counting for you.",
  "Count downwards by giving the loop a STEP of -1.",
  "Keep a running total that starts at 0 and grows by i on every pass.",
  "Loop i from 1 to 5 and print n * i each time.",
  "Start with 1 and multiply by every number from 1 to n. For 0 the loop never runs, so the answer stays 1.",
  "Start with 1 and multiply by a once for every step of the loop, b times in all. When b is 0 there are no steps, so the answer stays 1.",
  "n DIV 10 drops the last digit. Count how many times you can do that before n reaches 0.",
  "n MOD 10 is the last digit. Add it to a total, then drop it with n DIV 10.",
  "Build the answer from the last digit: reversed = reversed * 10 + n MOD 10, then drop that digit.",
  "A palindrome equals its own reverse. Reverse a copy of the number and compare it with the original.",
  "A prime has exactly two factors: 1 and itself. Count the factors of n and check for 2. This also makes 1 not prime.",
  "Try every i from 1 to n and count the ones where n MOD i is 0.",
  "Euclid's method: replace (a, b) with (b, a MOD b) until b is 0. The answer is a.",
  "The LCM is a * b DIV GCD. Keep copies of a and b, because the GCD loop changes them.",
  "Each term is the sum of the two before it. Keep two variables and slide them forward.",
  "Read n first, then read n values inside a loop while adding them up.",
  "Treat the first number as the biggest so far, then compare the rest against it.",
  "Read each number and add 1 to a counter when it is even.",
  "Start with position -1 and record the first match only. Keep looping so every input is read.",
  "MIN and MAX give the smallest and largest. The middle one is the total minus those two.",
  "Divide by 2 repeatedly. Each remainder is a binary digit, and each new digit goes one place higher (1, 10, 100...).",
  "A class is a blueprint. init stores w and h in SELF, and area() reads them back with SELF.w and SELF.h.",
  "Keep the balance as a field. In withdraw, change it only when x is not more than SELF.balance.",
  "Each NEW Counter() has its own value. Incrementing one object never changes the other.",
  "Dog EXTENDS Animal, so it gets Animal's methods. Writing speak() again in Dog replaces the parent's version for dogs.",
  "Each node stores a value and the next node. Creating NEW Node(x, head) puts the new node in front. NOTHING marks the end.",
];

export const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
