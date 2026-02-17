
-- Allow anyone to manage interviews (since auth was removed)
CREATE POLICY "Anyone can manage interviews"
ON public.interviews
FOR ALL
USING (true)
WITH CHECK (true);

-- Allow anyone to manage slots
CREATE POLICY "Anyone can manage slots"
ON public.slots
FOR ALL
USING (true)
WITH CHECK (true);

-- Allow anyone to manage bookings fully
CREATE POLICY "Anyone can manage all bookings"
ON public.bookings
FOR ALL
USING (true)
WITH CHECK (true);

-- Allow anyone to manage evaluations
CREATE POLICY "Anyone can manage evaluations"
ON public.evaluations
FOR ALL
USING (true)
WITH CHECK (true);

-- Allow anyone to manage certifications
CREATE POLICY "Anyone can manage certifications"
ON public.certifications
FOR ALL
USING (true)
WITH CHECK (true);
