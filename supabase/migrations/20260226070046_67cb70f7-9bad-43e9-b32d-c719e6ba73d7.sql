
-- =============================================
-- FIX ALL RLS POLICIES: Make them PERMISSIVE
-- =============================================

-- INTERVIEWS
DROP POLICY IF EXISTS "Admins can manage interviews" ON interviews;
DROP POLICY IF EXISTS "Anyone can view active interviews" ON interviews;

CREATE POLICY "Anyone can view active interviews" ON interviews FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "Admins can manage interviews" ON interviews FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- SLOTS
DROP POLICY IF EXISTS "Admins can manage slots" ON slots;
DROP POLICY IF EXISTS "Anyone can view slots" ON slots;

CREATE POLICY "Anyone can view slots" ON slots FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage slots" ON slots FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- BOOKINGS
DROP POLICY IF EXISTS "Admins can manage bookings" ON bookings;
DROP POLICY IF EXISTS "Anyone can create bookings" ON bookings;
DROP POLICY IF EXISTS "Anyone can view bookings" ON bookings;

CREATE POLICY "Anyone can view bookings" ON bookings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can create bookings" ON bookings FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admins can manage bookings" ON bookings FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- EVALUATIONS
DROP POLICY IF EXISTS "Admins can manage evaluations" ON evaluations;
DROP POLICY IF EXISTS "Anyone can view evaluations" ON evaluations;

CREATE POLICY "Anyone can view evaluations" ON evaluations FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage evaluations" ON evaluations FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- CERTIFICATIONS
DROP POLICY IF EXISTS "Admins can manage certifications" ON certifications;
DROP POLICY IF EXISTS "Anyone can view certifications" ON certifications;

CREATE POLICY "Anyone can view certifications" ON certifications FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage certifications" ON certifications FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- USER_ROLES
DROP POLICY IF EXISTS "Admins can manage all roles" ON user_roles;
DROP POLICY IF EXISTS "Users can view their own roles" ON user_roles;

CREATE POLICY "Users can view their own roles" ON user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admins can manage all roles" ON user_roles FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- PROFILES
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;

CREATE POLICY "Users can view their own profile" ON profiles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admins can view all profiles" ON profiles FOR SELECT TO authenticated USING (is_admin());
CREATE POLICY "Users can insert their own profile" ON profiles FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- Re-create the trigger for slot booking status updates (was missing)
DROP TRIGGER IF EXISTS update_slot_on_booking ON bookings;
CREATE TRIGGER update_slot_on_booking
  AFTER INSERT OR DELETE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_slot_booking_status();

-- Re-create the updated_at trigger for interviews
DROP TRIGGER IF EXISTS update_interviews_updated_at ON interviews;
CREATE TRIGGER update_interviews_updated_at
  BEFORE UPDATE ON interviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Re-create the updated_at trigger for profiles  
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
