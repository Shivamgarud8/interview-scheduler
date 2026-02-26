
-- Fix interviews RLS: drop restrictive, recreate as permissive
DROP POLICY IF EXISTS "Admins can manage interviews" ON interviews;
DROP POLICY IF EXISTS "Anyone can manage interviews" ON interviews;
DROP POLICY IF EXISTS "Anyone can view active interviews" ON interviews;

CREATE POLICY "Anyone can view active interviews" ON interviews FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage interviews" ON interviews FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- Fix slots RLS
DROP POLICY IF EXISTS "Admins can manage slots" ON slots;
DROP POLICY IF EXISTS "Anyone can manage slots" ON slots;
DROP POLICY IF EXISTS "Anyone can view slots" ON slots;

CREATE POLICY "Anyone can view slots" ON slots FOR SELECT USING (true);
CREATE POLICY "Admins can manage slots" ON slots FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- Fix bookings RLS
DROP POLICY IF EXISTS "Admins can manage bookings" ON bookings;
DROP POLICY IF EXISTS "Anyone can create bookings" ON bookings;
DROP POLICY IF EXISTS "Anyone can manage all bookings" ON bookings;
DROP POLICY IF EXISTS "Anyone can view bookings" ON bookings;

CREATE POLICY "Anyone can view bookings" ON bookings FOR SELECT USING (true);
CREATE POLICY "Anyone can create bookings" ON bookings FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can manage bookings" ON bookings FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- Fix evaluations RLS
DROP POLICY IF EXISTS "Admins can manage evaluations" ON evaluations;
DROP POLICY IF EXISTS "Anyone can manage evaluations" ON evaluations;
DROP POLICY IF EXISTS "Anyone can view evaluations" ON evaluations;

CREATE POLICY "Anyone can view evaluations" ON evaluations FOR SELECT USING (true);
CREATE POLICY "Admins can manage evaluations" ON evaluations FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- Fix certifications RLS
DROP POLICY IF EXISTS "Admins can manage certifications" ON certifications;
DROP POLICY IF EXISTS "Anyone can manage certifications" ON certifications;
DROP POLICY IF EXISTS "Anyone can view certifications" ON certifications;

CREATE POLICY "Anyone can view certifications" ON certifications FOR SELECT USING (true);
CREATE POLICY "Admins can manage certifications" ON certifications FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- Fix user_roles RLS
DROP POLICY IF EXISTS "Admins can manage all roles" ON user_roles;
DROP POLICY IF EXISTS "Users can view their own roles" ON user_roles;

CREATE POLICY "Users can view their own roles" ON user_roles FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Admins can manage all roles" ON user_roles FOR ALL USING (is_admin()) WITH CHECK (is_admin());
