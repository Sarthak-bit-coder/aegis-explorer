// Native tests for the dock rules: pio test -e native
#include <unity.h>
#include <initializer_list>
#include <stdio.h>
#include <string.h>
#include "sha256.h"
#include "rules.h"
#include "swap.h"
#include "ntag424.h"

using namespace aegis;

static const uint8_t KEY[] = "bench-key-for-tests";
static const size_t KEYLEN = sizeof(KEY) - 1;
static const int64_t T0 = 1796000100;

void setUp() {}
void tearDown() {}

static void sign(const char* msg, char sig[65], const uint8_t* key = KEY, size_t keyLen = KEYLEN) {
  uint8_t mac[32]; hmacSha256(key, keyLen, (const uint8_t*)msg, strlen(msg), mac); toHex(mac, sig);
}
static void approval(char* buf, size_t n, const char* nonce, int64_t iat, int64_t exp,
                     const char* module = "NAL-01", const char* drone = "X10-1", const char* inc = "INC-4100", int win = 120) {
  snprintf(buf, n, "{\"v\":1,\"sub\":\"badge-4471\",\"iat\":%lld,\"exp\":%lld,\"win\":%d,\"nonce\":\"%s\",\"incident\":\"%s\",\"module\":\"%s\",\"drone\":\"%s\"}",
           (long long)iat, (long long)exp, win, nonce, inc, module, drone);
}

// ---- crypto ----
void test_sha256_abc() {
  uint8_t d[32]; char h[65]; sha256((const uint8_t*)"abc", 3, d); toHex(d, h);
  TEST_ASSERT_EQUAL_STRING("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", h);
}
void test_hmac_rfc4231_case2() {
  uint8_t d[32]; char h[65];
  hmacSha256((const uint8_t*)"Jefe", 4, (const uint8_t*)"what do ya want for nothing?", 28, d); toHex(d, h);
  TEST_ASSERT_EQUAL_STRING("5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843", h);
}
void test_hmac_matches_node_signer() {
  const char* msg = "{\"v\":1,\"sub\":\"badge-4471\",\"iat\":1796000100,\"exp\":1796000700,\"nonce\":\"9f3a61c2d4b87e10\",\"incident\":\"INC-4100\",\"module\":\"NAL-01\",\"drone\":\"X10-1\"}";
  char sig[65]; sign(msg, sig);
  TEST_ASSERT_EQUAL_STRING("8492cc319095bfa019fc1656376b9fdc12a4476e532caff23ea77b94c0e1a46e", sig);
}

// ---- passport gate ----
static const Drone X10{"X10-1", 385};
static const Drone M4TD{"M4TD-1", 240};
void test_gate_go() {
  Passport p{"NAL-02", 140, "2027-09", 90, true};
  GateResult g = checkPassport(p, X10, "2026-11-23", Policy());
  TEST_ASSERT_TRUE(g.verdict == Verdict::go); TEST_ASSERT_EQUAL(0, g.nReasons);
}
void test_gate_mass_always_blocks() {
  Passport p{"FLT-01", 356, "2029-06", 95, true};
  TEST_ASSERT_TRUE(checkPassport(p, M4TD, "2026-11-23", Policy()).verdict == Verdict::blocked);
  Passport edge{"X", 385, "2029-06", 95, true};  // logic.js: must be strictly under
  TEST_ASSERT_TRUE(checkPassport(edge, X10, "2026-11-23", Policy()).has(Code::mass));
}
void test_gate_expiry_valid_through_month_end() {
  Passport p{"NAL-01", 140, "2026-11", 88, true};
  TEST_ASSERT_TRUE(checkPassport(p, X10, "2026-11-30", Policy()).verdict == Verdict::go);
  TEST_ASSERT_TRUE(checkPassport(p, X10, "2026-12-01", Policy()).verdict == Verdict::blocked);
}
void test_gate_expiry_agency_warn() {
  Passport p{"NAL-01", 140, "2026-10", 88, true};
  Policy pol; pol.expiry = Rule::warn;
  GateResult g = checkPassport(p, X10, "2026-11-23", pol);
  TEST_ASSERT_TRUE(g.verdict == Verdict::warn); TEST_ASSERT_TRUE(g.has(Code::expiry));
}
void test_gate_charge_floor_ignores_agency() {
  Policy pol; pol.charge = Rule::warn;
  Passport low{"COM-01", 234, "2030-01", 41, true};
  TEST_ASSERT_TRUE(checkPassport(low, X10, "2026-11-23", pol).verdict == Verdict::warn);
  Passport flat{"COM-01", 234, "2030-01", 10, true};
  TEST_ASSERT_TRUE(checkPassport(flat, X10, "2026-11-23", pol).verdict == Verdict::blocked);
}
void test_gate_seat_blocks() {
  Passport p{"BLD-01", 211, "2028-03", 92, false};
  TEST_ASSERT_TRUE(checkPassport(p, X10, "2026-11-23", Policy()).has(Code::seat));
}

// ---- approvals ----
#define CODE_EQ(want, got) TEST_ASSERT_EQUAL_STRING(codeName(want), codeName(got))
static Clock clk(int64_t now) { return Clock{true, now, T0 - 3600}; }
static const Expect E{"INC-4100", "NAL-01", "X10-1"};
void test_token_good_then_replayed() {
  char m[256], s[65]; approval(m, sizeof m, "0123456789abcdef", T0, T0 + 600); sign(m, s);
  NonceStore used;
  ApprovalResult a = verifyApproval(m, s, KEY, KEYLEN, E, clk(T0 + 5), used);
  TEST_ASSERT_TRUE(a.ok()); TEST_ASSERT_EQUAL_STRING("badge-4471", a.sub); TEST_ASSERT_EQUAL(120, a.win);
  CODE_EQ(Code::token_replayed, verifyApproval(m, s, KEY, KEYLEN, E, clk(T0 + 6), used).code);
}
void test_token_replay_late_in_life() {
  // iat 30 s ahead of the dock is allowed, so the token lives until T0 + 660: the nonce must be remembered that long.
  char m[256], s[65]; approval(m, sizeof m, "0123456789abcdef", T0 + 30, T0 + 630); sign(m, s);
  NonceStore used;
  TEST_ASSERT_TRUE(verifyApproval(m, s, KEY, KEYLEN, E, clk(T0), used).ok());
  CODE_EQ(Code::token_replayed, verifyApproval(m, s, KEY, KEYLEN, E, clk(T0 + 650), used).code);
}
void test_token_forged() {
  char m[256], s[65]; approval(m, sizeof m, "0123456789abcdef", T0, T0 + 600);
  const uint8_t wrong[] = "someone-else"; sign(m, s, wrong, sizeof(wrong) - 1);
  NonceStore used;
  CODE_EQ(Code::token_forged, verifyApproval(m, s, KEY, KEYLEN, E, clk(T0), used).code);
  sign(m, s); m[20] ^= 1;  // tamper one byte after signing
  CODE_EQ(Code::token_forged, verifyApproval(m, s, KEY, KEYLEN, E, clk(T0), used).code);
  CODE_EQ(Code::token_forged, verifyApproval(m, "short", KEY, KEYLEN, E, clk(T0), used).code);
}
void test_token_expired_with_skew() {
  char m[256], s[65]; approval(m, sizeof m, "1111111111111111", T0, T0 + 600); sign(m, s);
  NonceStore used;
  CODE_EQ(Code::token_expired, verifyApproval(m, s, KEY, KEYLEN, E, clk(T0 + 631), used).code);
  TEST_ASSERT_TRUE(verifyApproval(m, s, KEY, KEYLEN, E, clk(T0 + 629), used).ok());
}
void test_token_wrong_module_drone_incident_or_window() {
  char m[256], s[65]; NonceStore used;
  approval(m, sizeof m, "2222222222222222", T0, T0 + 600, "BLD-01"); sign(m, s);
  CODE_EQ(Code::token_wrong, verifyApproval(m, s, KEY, KEYLEN, E, clk(T0), used).code);
  approval(m, sizeof m, "2222222222222222", T0, T0 + 600, "NAL-01", "M4TD-1"); sign(m, s);
  CODE_EQ(Code::token_wrong, verifyApproval(m, s, KEY, KEYLEN, E, clk(T0), used).code);
  approval(m, sizeof m, "2222222222222222", T0, T0 + 600, "NAL-01", "X10-1", "INC-9999"); sign(m, s);
  CODE_EQ(Code::token_wrong, verifyApproval(m, s, KEY, KEYLEN, E, clk(T0), used).code);
  approval(m, sizeof m, "2222222222222222", T0, T0 + 601); sign(m, s);  // valid for longer than 600 s
  CODE_EQ(Code::token_wrong, verifyApproval(m, s, KEY, KEYLEN, E, clk(T0), used).code);
  approval(m, sizeof m, "2222222222222222", T0 + 90, T0 + 600); sign(m, s);  // dated in the future
  CODE_EQ(Code::token_wrong, verifyApproval(m, s, KEY, KEYLEN, E, clk(T0), used).code);
  for (int w : {0, -5, 301}) {
    approval(m, sizeof m, "2222222222222222", T0, T0 + 600, "NAL-01", "X10-1", "INC-4100", w); sign(m, s);
    CODE_EQ(Code::token_wrong, verifyApproval(m, s, KEY, KEYLEN, E, clk(T0), used).code);
  }
}
void test_token_refused_without_clock_or_from_before_boot() {
  char m[256], s[65]; approval(m, sizeof m, "3333333333333333", T0, T0 + 600); sign(m, s);
  NonceStore used;
  CODE_EQ(Code::clock_unknown, verifyApproval(m, s, KEY, KEYLEN, E, Clock{false, T0, 0}, used).code);
  CODE_EQ(Code::token_replayed, verifyApproval(m, s, KEY, KEYLEN, E, Clock{true, T0 + 100, T0 + 60}, used).code);
}

// ---- swap machine ----
// A small model of the lift, finger and latch, so the tests catch a wrong order and not only a wrong answer.
enum class LatchFault { none, misses, halfHeld };
struct FakeHw : Hw {
  bool jamLift = false, jamTop = false, tagOk = true, link = true, cartAccepts = true, moving = false;
  int extraG = 0; float v5 = 5.0f; const char* tagId = nullptr;
  int passportG = 140, took = 0, tagMm = kLiftReadMm;
  LatchFault fault = LatchFault::none;
  int mm = 0, pushes = 0, atTurn = -1; bool pushed = false, onLift = false, latched = false, jammed = false, dropped = false;
  int elapsedS() override { return took; }
  bool carouselTo(int) override { atTurn = mm; return true; }
  bool liftTo(int to) override {
    if (to > 0 && jamLift) return false;
    if (to == kLiftFullMm && jamTop) return false;
    if (to > mm && mm == 0 && !latched) onLift = true;                  // picks the module out of its cup
    if (to == kLiftFullMm && onLift && !pushed) jammed = true;          // studs meet a closed slide
    mm = to; if (!mm) onLift = false;
    return true;
  }
  bool topStop() override { return mm == kLiftFullMm; }
  void finger(bool on) override {
    if (on && !pushed) pushes++;
    if (on && latched) { latched = false; if (mm == kLiftFullMm) onLift = true; else dropped = true; }
    if (!on && pushed && mm == kLiftFullMm && onLift && fault != LatchFault::misses) { latched = true; onLift = false; }
    if (!on && pushed && mm == kLiftCheckMm) jammed = true;             // let go with the studs still in the mount
    pushed = on;
  }
  bool readTag(char* out, int n) override { if (!tagOk || mm != tagMm) return false; snprintf(out, n, "%s", tagId); return true; }
  int weighG() override { return latched ? (fault == LatchFault::halfHeld ? 60 : 0) : onLift ? passportG + extraG : 0; }
  bool sendApproval(const char*, const char*) override { return cartAccepts; }
  float rail5() override { return v5; }
  float rail12() override { return 12.0f; }
  bool linkUp() override { return link; }
  bool anyMoving() override { return moving; }
};
static Dock* makeDock(FakeHw& hw) {
  Dock* d = new Dock(hw, KEY, KEYLEN);  // leaked on purpose: a test process
  d->slots[0] = Slot{true, Passport{"NAL-01", 140, "2026-10", 88, true}, "NAL"};  // expired
  d->slots[1] = Slot{true, Passport{"NAL-02", 140, "2027-09", 90, true}, "NAL"};
  d->slots[2] = Slot{true, Passport{"FLT-01", 356, "2029-06", 95, true}, "FLT"};
  return d;
}
static SwapResult swap(FakeHw& hw, const char* nonce, const Drone& dr = X10, const char* type = "NAL", Dock* reuse = nullptr) {
  static char m[256], s[65];
  approval(m, sizeof m, nonce, T0, T0 + 600, hw.tagId, dr.id); sign(m, s);
  Dock* d = reuse ? reuse : makeDock(hw);
  return d->run(SwapRequest{type, "INC-4100", dr, "2026-11-23", m, s}, clk(T0 + 10));
}
void test_swap_happy_path_skips_expired() {
  FakeHw hw; hw.tagId = "NAL-02";
  SwapResult r = swap(hw, "aaaaaaaaaaaaaaaa");
  TEST_ASSERT_TRUE(r.ok); TEST_ASSERT_EQUAL(1, r.slot); TEST_ASSERT_EQUAL(7, r.nSteps); TEST_ASSERT_EQUAL(1, hw.pushes);
  TEST_ASSERT_EQUAL_STRING("w11", stepWire(r.steps[6]));
  TEST_ASSERT_TRUE(hw.latched); TEST_ASSERT_FALSE(hw.pushed); TEST_ASSERT_FALSE(hw.jammed); TEST_ASSERT_EQUAL(0, hw.mm); TEST_ASSERT_EQUAL(0, hw.atTurn);
}
void test_lite_module_is_swapped_without_arming_but_keeps_every_other_check() {
  const Passport lite{"NAL-02", 74, "2027-09", 0, false, true};
  TEST_ASSERT_TRUE(checkPassport(lite, M4TD, "2026-11-23", Policy()).verdict == Verdict::go);
  FakeHw hw; hw.tagId = "NAL-02"; hw.passportG = 74; hw.cartAccepts = false;  // nothing on board to answer
  Dock* d = makeDock(hw); d->slots[1] = Slot{true, lite, "NAL"};
  SwapResult r = swap(hw, "abababababababa1", X10, "NAL", d);
  TEST_ASSERT_TRUE(r.ok); TEST_ASSERT_EQUAL(7, r.nSteps); TEST_ASSERT_TRUE(hw.latched);
  hw.latched = false;  // the drone flew off with it, and a fresh cup is in the slot
  CODE_EQ(Code::token_replayed, swap(hw, "abababababababa1", X10, "NAL", d).reason);
  FakeHw h; h.tagId = "NAL-02"; h.passportG = 74; h.extraG = 30;
  Dock* e = makeDock(h); e->slots[1] = Slot{true, lite, "NAL"};
  CODE_EQ(Code::weigh, swap(h, "abababababababa2", X10, "NAL", e).reason); TEST_ASSERT_EQUAL(0, h.pushes);
}
void test_swap_refusals_never_move_the_finger() {
  FakeHw a; a.tagId = "NAL-02"; a.jamLift = true;
  SwapResult r = swap(a, "bbbbbbbbbbbbbbbb"); CODE_EQ(Code::jam, r.reason); TEST_ASSERT_EQUAL_STRING("lift", stepName(r.blockedAt));
  FakeHw b; b.tagId = "NAL-02"; b.extraG = 30;
  r = swap(b, "cccccccccccccccc"); CODE_EQ(Code::weigh, r.reason);
  FakeHw c; c.tagId = "NAL-02"; c.tagOk = false;
  r = swap(c, "dddddddddddddddd"); CODE_EQ(Code::tag, r.reason);
  FakeHw d; d.tagId = "NAL-02"; d.v5 = 4.1f;
  r = swap(d, "eeeeeeeeeeeeeeee"); CODE_EQ(Code::brownout, r.reason);
  FakeHw e; e.tagId = "NAL-02"; e.link = false;
  r = swap(e, "ffffffffffffffff"); CODE_EQ(Code::link_lost, r.reason);
  FakeHw f; f.tagId = "NAL-02"; f.moving = true;
  r = swap(f, "1212121212121212"); CODE_EQ(Code::overlap, r.reason);
  TEST_ASSERT_EQUAL(0, a.pushes + b.pushes + c.pushes + d.pushes + e.pushes + f.pushes);
  TEST_ASSERT_EQUAL(0, b.mm + c.mm + e.mm);  // back in the cup
}
void test_swap_missing_and_overweight() {
  FakeHw a; a.tagId = "NAL-02";
  CODE_EQ(Code::no_cartridge, swap(a, "1313131313131313", X10, "BLD").reason);
  FakeHw b; b.tagId = "FLT-01"; b.passportG = 356;
  CODE_EQ(Code::mass, swap(b, "1414141414141414", M4TD, "FLT").reason);
}
void test_swap_replay_across_two_swaps() {
  FakeHw hw; hw.tagId = "NAL-02";
  Dock* d = makeDock(hw);
  TEST_ASSERT_TRUE(swap(hw, "abababababababab", X10, "NAL", d).ok);
  SwapResult r = swap(hw, "abababababababac", X10, "NAL", d);
  CODE_EQ(Code::weigh, r.reason);                         // the module is already on the drone: an empty cup goes no further
  CODE_EQ(Code::none, d->unload()); int before = hw.pushes;
  r = swap(hw, "abababababababab", X10, "NAL", d);
  CODE_EQ(Code::token_replayed, r.reason); TEST_ASSERT_EQUAL(before, hw.pushes);
}

void test_swap_expiry_is_judged_at_the_token_step() {
  FakeHw hw; hw.tagId = "NAL-02"; hw.took = 700;  // a swap that stalled until the approval ran out
  CODE_EQ(Code::token_expired, swap(hw, "abcdabcdabcdabcd").reason); TEST_ASSERT_EQUAL(0, hw.pushes);
}
void test_swap_cartridge_that_does_not_arm_stops_the_release() {
  FakeHw hw; hw.tagId = "NAL-02"; hw.cartAccepts = false;
  CODE_EQ(Code::link_lost, swap(hw, "abcdabcdabcdabce").reason); TEST_ASSERT_EQUAL(0, hw.pushes);
}
void test_swap_weigh_tolerance_matches_specs() {
  FakeHw a; a.tagId = "NAL-02"; a.extraG = 15; TEST_ASSERT_TRUE(swap(a, "abcdabcdabcdabcf").ok);
  FakeHw b; b.tagId = "NAL-02"; b.extraG = 16; CODE_EQ(Code::weigh, swap(b, "abcdabcdabcdabc0").reason);
}

void test_swap_latch_is_proved_by_the_scale() {
  FakeHw a; a.tagId = "NAL-02"; a.fault = LatchFault::misses;
  SwapResult r = swap(a, "abcdabcdabcdabd1"); CODE_EQ(Code::jam, r.reason); TEST_ASSERT_EQUAL_STRING("release", stepName(r.blockedAt));
  TEST_ASSERT_FALSE(r.ok); TEST_ASSERT_EQUAL(0, a.mm);               // the module came down with the lift
  FakeHw b; b.tagId = "NAL-02"; b.fault = LatchFault::halfHeld;
  r = swap(b, "abcdabcdabcdabd2"); CODE_EQ(Code::jam, r.reason); TEST_ASSERT_EQUAL(kLiftCheckMm, b.mm);  // stays under it
}
void test_swap_jam_at_the_top_comes_down_with_the_finger_pushed() {
  FakeHw a; a.tagId = "NAL-02"; a.jamTop = true;
  SwapResult r = swap(a, "abcdabcdabcdabd3"); CODE_EQ(Code::jam, r.reason); TEST_ASSERT_EQUAL_STRING("endstop", stepName(r.blockedAt));
  TEST_ASSERT_EQUAL(0, a.mm); TEST_ASSERT_FALSE(a.pushed); TEST_ASSERT_FALSE(a.jammed);
}
void test_swap_uses_the_tag_height_set_for_this_dock() {
  FakeHw a; a.tagId = "NAL-02"; a.tagMm = 76; Dock* d = makeDock(a); d->readMm = 76;
  TEST_ASSERT_TRUE(swap(a, "abcdabcdabcdabd5", X10, "NAL", d).ok);
}
void test_unload_brings_the_module_down() {
  FakeHw a; a.tagId = "NAL-02"; Dock* d = makeDock(a);
  TEST_ASSERT_TRUE(swap(a, "abcdabcdabcdabd4", X10, "NAL", d).ok);
  CODE_EQ(Code::none, d->unload());
  TEST_ASSERT_FALSE(a.latched); TEST_ASSERT_FALSE(a.dropped); TEST_ASSERT_FALSE(a.jammed); TEST_ASSERT_FALSE(a.pushed); TEST_ASSERT_EQUAL(0, a.mm);
  FakeHw b; b.v5 = 4.1f; CODE_EQ(Code::brownout, makeDock(b)->unload()); TEST_ASSERT_EQUAL(0, b.pushes);
}
void test_motion_numbers_match_the_cad() {
  TEST_ASSERT_EQUAL(83600, liftSteps(kLiftFullMm));
  TEST_ASSERT_EQUAL(3200, carouselSteps(360)); TEST_ASSERT_EQUAL(640, carouselSteps(72)); TEST_ASSERT_EQUAL(2560, carouselSteps(288));
  TEST_ASSERT_EQUAL(4 * 83600, liftSteps(kLiftFullMm, 2));  // the finer screw
  TEST_ASSERT_EQUAL(107, fingerAngle(90, 1, 17)); TEST_ASSERT_EQUAL(73, fingerAngle(90, -1, 17));
  TEST_ASSERT_EQUAL(112, fingerAngle(95, 1, 40));           // never past 17, whatever it is asked for
  TEST_ASSERT_EQUAL(90, fingerAngle(90, 1, -5));
}

// ---- cartridge window ----
static void cartMsg(char* m, char* s, const char* nonce, int win, const char* module = "NAL-01", int later = 0) {
  approval(m, 256, nonce, T0 + later, T0 + later + 600, module, "X10-1", "INC-4100", win); sign(m, s);
}
void test_cartridge_enforces_window_without_dock_or_clock() {
  char m[256], s[65]; cartMsg(m, s, "cdcdcdcdcdcdcdcd", 120);
  Cartridge c("NAL-01", KEY, KEYLEN);
  TEST_ASSERT_FALSE(c.mayRelease(0, 4000));  // closed at power-up
  CODE_EQ(Code::none, c.arm(m, s, 5000, 4000));
  TEST_ASSERT_TRUE(c.mayRelease(5000 + 119999, 4000));
  TEST_ASSERT_FALSE(c.mayRelease(5000 + 120000, 4000));  // dock gone, link gone: the cartridge still closes
  TEST_ASSERT_FALSE(c.mayRelease(6000, 4000));           // and stays closed
  CODE_EQ(Code::token_replayed, c.arm(m, s, 6000, 4000));
}
void test_cartridge_window_survives_uptime_rollover() {
  char m[256], s[65]; cartMsg(m, s, "cdcdcdcdcdcdcdce", 10);
  Cartridge c("NAL-01", KEY, KEYLEN); uint32_t t = 0xFFFFFFFFu - 2000;
  CODE_EQ(Code::none, c.arm(m, s, t, 4000));
  TEST_ASSERT_TRUE(c.mayRelease(t + 9000, 4000)); TEST_ASSERT_FALSE(c.mayRelease(t + 10000, 4000));
}
void test_cartridge_low_battery_and_single_use_fail_closed() {
  char m[256], s[65]; cartMsg(m, s, "cdcdcdcdcdcdcdcf", 60);
  Cartridge c("NAL-01", KEY, KEYLEN);
  CODE_EQ(Code::charge, c.arm(m, s, 0, 3400));
  CODE_EQ(Code::none, c.arm(m, s, 0, 3900));  // a refusal for low battery does not burn the approval
  TEST_ASSERT_FALSE(c.mayRelease(1000, 3400)); TEST_ASSERT_FALSE(c.mayRelease(1001, 3900));
  cartMsg(m, s, "cdcdcdcdcdcdcdd0", 60, "NAL-01", 1);
  CODE_EQ(Code::none, c.arm(m, s, 2000, 3900)); TEST_ASSERT_TRUE(c.mayRelease(2001, 3900));
  c.released(); TEST_ASSERT_FALSE(c.mayRelease(2002, 3900));
}
void test_cartridge_refuses_bad_window_forgery_and_other_module() {
  char m[256], s[65]; Cartridge c("NAL-01", KEY, KEYLEN);
  for (int w : {0, 301}) { cartMsg(m, s, "cdcdcdcdcdcdcdd1", w); CODE_EQ(Code::token_wrong, c.arm(m, s, 0, 4000)); }
  cartMsg(m, s, "cdcdcdcdcdcdcdd1", 60, "BLD-01"); CODE_EQ(Code::token_wrong, c.arm(m, s, 0, 4000));
  cartMsg(m, s, "cdcdcdcdcdcdcdd1", 60); s[0] = s[0] == 'a' ? 'b' : 'a'; CODE_EQ(Code::token_forged, c.arm(m, s, 0, 4000));
  TEST_ASSERT_FALSE(c.mayRelease(1, 4000));
}
void test_cartridge_never_takes_an_old_approval_again() {
  char m[256], s[65], first[256], fs[65]; Cartridge c("NAL-01", KEY, KEYLEN);
  for (int i = 0; i < 1000; i++) {  // no limit on how many it can take in its life
    cartMsg(m, s, "cdcdcdcdcdcdcdd2", 5, "NAL-01", i);
    if (!i) { strcpy(first, m); strcpy(fs, s); }
    CODE_EQ(Code::none, c.arm(m, s, i, 4000));
  }
  CODE_EQ(Code::token_replayed, c.arm(first, fs, 1001, 4000));
  CODE_EQ(Code::token_replayed, c.arm(m, s, 1002, 4000));
  Cartridge after("NAL-01", KEY, KEYLEN, c.lastIat());  // power lost and back
  CODE_EQ(Code::token_replayed, after.arm(m, s, 0, 4000));
}

// ---- signed tag (NTAG 424 DNA) ----
void test_aes_fips197_and_cmac_rfc4493() {
  uint8_t k[16], p[16], o[16]; for (int i = 0; i < 16; i++) { k[i] = i; p[i] = i * 0x11; }
  aes128(k, p, o);
  const uint8_t want[16] = {0x69,0xc4,0xe0,0xd8,0x6a,0x7b,0x04,0x30,0xd8,0xcd,0xb7,0x80,0x70,0xb4,0xc5,0x5a};
  TEST_ASSERT_EQUAL_HEX8_ARRAY(want, o, 16);
  const uint8_t rk[16] = {0x2b,0x7e,0x15,0x16,0x28,0xae,0xd2,0xa6,0xab,0xf7,0x15,0x88,0x09,0xcf,0x4f,0x3c};
  const uint8_t empty[16] = {0xbb,0x1d,0x69,0x29,0xe9,0x59,0x37,0x28,0x7f,0xa3,0x7d,0x12,0x9b,0x75,0x67,0x46};
  aesCmac(rk, nullptr, 0, o); TEST_ASSERT_EQUAL_HEX8_ARRAY(empty, o, 16);
}
void test_sun_accepts_a_real_tap_and_refuses_clones() {
  const uint8_t key[16] = {0}; SunTag t;  // the worked example in NXP AN12196
  TEST_ASSERT_TRUE(parseSun("https://x/?u=04DE5F1EACC040&c=00003D&s=94EED9EE65337086", &t));
  TEST_ASSERT_EQUAL(61, t.counter);
  TEST_ASSERT_TRUE(verifySun(t, key, 60));
  TEST_ASSERT_FALSE(verifySun(t, key, 61));  // the same tap again: a copied tag
  SunTag bad = t; bad.counter = 62; TEST_ASSERT_FALSE(verifySun(bad, key, 60));
  bad = t; bad.uid[6] ^= 1; TEST_ASSERT_FALSE(verifySun(bad, key, 60));
  TEST_ASSERT_FALSE(parseSun("aegis:NAL-02", &t));
  TEST_ASSERT_FALSE(parseSun("u=04DE5F1EACC040&c=00003D&s=94EED9EE6533708", &t));
}

int main() {
  UNITY_BEGIN();
  RUN_TEST(test_sha256_abc);
  RUN_TEST(test_hmac_rfc4231_case2);
  RUN_TEST(test_hmac_matches_node_signer);
  RUN_TEST(test_gate_go);
  RUN_TEST(test_gate_mass_always_blocks);
  RUN_TEST(test_gate_expiry_valid_through_month_end);
  RUN_TEST(test_gate_expiry_agency_warn);
  RUN_TEST(test_gate_charge_floor_ignores_agency);
  RUN_TEST(test_gate_seat_blocks);
  RUN_TEST(test_token_good_then_replayed);
  RUN_TEST(test_token_replay_late_in_life);
  RUN_TEST(test_token_forged);
  RUN_TEST(test_token_expired_with_skew);
  RUN_TEST(test_token_wrong_module_drone_incident_or_window);
  RUN_TEST(test_token_refused_without_clock_or_from_before_boot);
  RUN_TEST(test_swap_happy_path_skips_expired);
  RUN_TEST(test_swap_latch_is_proved_by_the_scale);
  RUN_TEST(test_swap_jam_at_the_top_comes_down_with_the_finger_pushed);
  RUN_TEST(test_swap_uses_the_tag_height_set_for_this_dock);
  RUN_TEST(test_unload_brings_the_module_down);
  RUN_TEST(test_motion_numbers_match_the_cad);
  RUN_TEST(test_lite_module_is_swapped_without_arming_but_keeps_every_other_check);
  RUN_TEST(test_swap_refusals_never_move_the_finger);
  RUN_TEST(test_swap_missing_and_overweight);
  RUN_TEST(test_swap_replay_across_two_swaps);
  RUN_TEST(test_swap_expiry_is_judged_at_the_token_step);
  RUN_TEST(test_swap_cartridge_that_does_not_arm_stops_the_release);
  RUN_TEST(test_swap_weigh_tolerance_matches_specs);
  RUN_TEST(test_cartridge_enforces_window_without_dock_or_clock);
  RUN_TEST(test_cartridge_window_survives_uptime_rollover);
  RUN_TEST(test_cartridge_low_battery_and_single_use_fail_closed);
  RUN_TEST(test_cartridge_refuses_bad_window_forgery_and_other_module);
  RUN_TEST(test_cartridge_never_takes_an_old_approval_again);
  RUN_TEST(test_aes_fips197_and_cmac_rfc4493);
  RUN_TEST(test_sun_accepts_a_real_tap_and_refuses_clones);
  return UNITY_END();
}
