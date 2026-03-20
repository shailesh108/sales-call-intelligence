-- =============================================================================
-- Randomize customer_name, customer_phone, customer_location on ALL calls
-- =============================================================================
-- Run in Supabase → SQL Editor → New query → Run once.
--
-- IMPORTANT: Uncorrelated subqueries in UPDATE are evaluated ONCE in Postgres,
-- so every row would get the same name (e.g. "Shawn Ford"). This script joins
-- per row and uses ORDER BY random(), c2.id so each call gets its own pick.
--
-- Does NOT change customer_email (portal access stays as-is).
-- Optional block at the bottom sets customer_email for dev seed portal.
-- =============================================================================

UPDATE public.calls c
SET
  customer_name = x.customer_name,
  customer_phone = x.customer_phone,
  customer_location = x.customer_location
FROM (
  SELECT
    c2.id,
    (
      SELECT v
      FROM (
        VALUES
          ('Alex Martinez'),
          ('Jordan O''Brien'),
          ('Taylor Walsh'),
          ('Riley Patel'),
          ('Casey Nakamura'),
          ('Morgan Kowalski'),
          ('Jamie Fernández'),
          ('Quinn Okonkwo'),
          ('Reese Hansen'),
          ('Skyler Reyes'),
          ('Dakota Cohen'),
          ('Rowan Silva'),
          ('Cameron Murphy'),
          ('Blake Nguyen'),
          ('Logan Khan'),
          ('Parker Bergström'),
          ('Harper Costa'),
          ('Emery Yamamoto'),
          ('Finley Dubois'),
          ('Hayden Carvalho'),
          ('Sage Mitchell'),
          ('River Thompson'),
          ('Phoenix Anderson'),
          ('Eden Robinson'),
          ('Charlie Stewart'),
          ('Avery Collins'),
          ('Devon Hughes'),
          ('Reagan Foster'),
          ('Sydney Butler'),
          ('Peyton Simmons'),
          ('Kendall Bryant'),
          ('Marley Russell'),
          ('Lennox Griffin'),
          ('Remy Hayes'),
          ('Shawn Ford'),
          ('Terry Hamilton'),
          ('Chris Wallace'),
          ('Pat Spencer'),
          ('Drew Gardner'),
          ('Sam Stephens'),
          ('Robin Castillo'),
          ('Jessie Vaughn'),
          ('Micah Owens'),
          ('Noah Zimmerman'),
          ('Iris Chambers'),
          ('Elle Figueroa'),
          ('Dana Wheeler'),
          ('Kai McDaniel'),
          ('Bo Curtis'),
          ('Max Dalton'),
          ('Jo Underwood'),
          ('Val Bishop'),
          ('Ash Hendrix'),
          ('Lane Crosby'),
          ('Reed Dalton'),
          ('Tate Holloway'),
          ('Gray Mercer'),
          ('Jules Archer'),
          ('Sloane Whitaker'),
          ('Blair Donovan'),
          ('Dallas Ramsey'),
          ('Monroe Shea')
      ) AS t (v)
      ORDER BY random(), c2.id
      LIMIT 1
    ) AS customer_name,
    (
      SELECT v
      FROM (
        VALUES
          ('+1 (512) 204-3819'),
          ('+1 (303) 441-7720'),
          ('+1 (415) 628-9034'),
          ('+1 (206) 339-1156'),
          ('+1 (917) 882-4401'),
          ('+1 (312) 551-2298'),
          ('+1 (602) 714-6630'),
          ('+1 (801) 390-8842'),
          ('+1 (404) 267-5091'),
          ('+1 (617) 445-3377'),
          ('+1 (469) 812-9012'),
          ('+1 (702) 633-4488'),
          ('+1 (615) 290-7715'),
          ('+1 (503) 418-6204'),
          ('+1 (720) 559-1836'),
          ('+1 (214) 673-9920'),
          ('+1 (713) 402-5518'),
          ('+1 (404) 891-2044'),
          ('+1 (305) 556-4471'),
          ('+1 (646) 228-9933'),
          ('+1 (415) 301-6672'),
          ('+1 (510) 449-8201'),
          ('+1 (925) 388-1144'),
          ('+1 (480) 612-7755'),
          ('+1 (602) 955-3309')
      ) AS t (v)
      ORDER BY random(), c2.id
      LIMIT 1
    ) AS customer_phone,
    (
      SELECT v
      FROM (
        VALUES
          ('Austin, TX'),
          ('Denver, CO'),
          ('Portland, OR'),
          ('Seattle, WA'),
          ('Chicago, IL'),
          ('Atlanta, GA'),
          ('Phoenix, AZ'),
          ('Nashville, TN'),
          ('Boston, MA'),
          ('San Diego, CA'),
          ('Minneapolis, MN'),
          ('Miami, FL'),
          ('Philadelphia, PA'),
          ('Salt Lake City, UT'),
          ('Raleigh, NC'),
          ('Detroit, MI'),
          ('Kansas City, MO'),
          ('Tampa, FL'),
          ('Charlotte, NC'),
          ('Las Vegas, NV'),
          ('Dallas, TX'),
          ('Houston, TX'),
          ('San Jose, CA'),
          ('Columbus, OH'),
          ('Indianapolis, IN')
      ) AS t (v)
      ORDER BY random(), c2.id
      LIMIT 1
    ) AS customer_location
  FROM public.calls c2
) x
WHERE c.id = x.id;

-- Optional: set portal email on every call so customer@seed.local sees all (dev only).
-- Uncomment if you use the seed customer account:
-- UPDATE public.calls
-- SET customer_email = lower(trim('customer@seed.local'))
-- WHERE customer_email IS NULL OR trim(customer_email) = '';
