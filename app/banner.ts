import { info } from "../utils/logger.js";

export const ASCII_ART = `
                                                                                                 
VVVVVVVV           VVVVVVVVNNNNNNNN        NNNNNNNN                 UUUUUUUU     UUUUUUUUKKKKKKKKK    KKKKKKKK
V::::::V           V::::::VN:::::::N       N::::::N                 U::::::U     U::::::UK:::::::K    K:::::K
V::::::V           V::::::VN::::::::N      N::::::N                 U::::::U     U::::::UK:::::::K    K:::::K
V::::::V           V::::::VN:::::::::N     N::::::N                 UU:::::U     U:::::UUK:::::::K   K::::::K
 V:::::V           V:::::V N::::::::::N    N::::::N                  U:::::U     U:::::U KK::::::K  K:::::KKK
  V:::::V         V:::::V  N:::::::::::N   N::::::N                  U:::::D     D:::::U   K:::::K K:::::K   
   V:::::V       V:::::V   N:::::::N::::N  N::::::N                  U:::::D     D:::::U   K::::::K:::::K    
    V:::::V     V:::::V    N::::::N N::::N N::::::N ---------------  U:::::D     D:::::U   K:::::::::::K     
     V:::::V   V:::::V     N::::::N  N::::N:::::::N -:::::::::::::-  U:::::D     D:::::U   K:::::::::::K     
      V:::::V V:::::V      N::::::N   N:::::::::::N ---------------  U:::::D     D:::::U   K::::::K:::::K    
       V:::::V:::::V       N::::::N    N::::::::::N                  U:::::D     D:::::U   K:::::K K:::::K   
        V:::::::::V        N::::::N     N:::::::::N                  U::::::U   U::::::U KK::::::K  K:::::KKK
         V:::::::V         N::::::N      N::::::::N                  U:::::::UUU:::::::U K:::::::K   K::::::K
          V:::::V          N::::::N       N::::::::N                   UU:::::::::::::UU  K:::::::K    K:::::K
           V:::V           N::::::N        N::::::N                     UU:::::::::UU    K:::::::K    K:::::K
            VVV            NNNNNNNN         NNNNNNN                       UUUUUUUUU      KKKKKKKKK    KKKKKKK
                                                                                                                                                                                                             
`;

export function printBanner(): void {
  info(ASCII_ART);
  info("============================================================================");
  info("  VNUK - Automation toolkit by Tran Ngoc Quan (a.k.a. Akio Ckist) - v1.0.0");
  info("============================================================================");
}