// ==UserScript==
// @name         Element451 - UI Perfection v2
// @namespace    http://tampermonkey.net/
// @version      2.348
// @description  Merge workflow automation for Element451's redesigned "Deduplication" review-queue UI (elm-deduplication-index / elm-duplicate-field-diff-form)
// @author       You
// @match        https://*.element451.io/*
// @grant        none
// @updateURL    https://raw.githubusercontent.com/totallygeekdom/csusb-de-dup-extension/main/Element451-UI-Perfection-v2.user.js
// @downloadURL  https://raw.githubusercontent.com/totallygeekdom/csusb-de-dup-extension/main/Element451-UI-Perfection-v2.user.js
// ==/UserScript==
(function () {
    'use strict';
    // Runs once per page even if it is installed twice (e.g. in Tampermonkey and in the Chrome extension).
    if (window.__elm451UiPerfectionLoaded) return;
    window.__elm451UiPerfectionLoaded = true;
    const VERSION = '2.348'; // keep in sync with @version
    // Browser storage can refuse a read (blocked by a policy) or a write (full: the Database script's entries share the same few MB).
    // Neither may stop the script mid-step (a failed counter write used to keep "Next duplicate" from being pressed), so every
    // read and write goes through these: a refused read is "nothing stored", a refused write returns false.
    const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
    // Chrome's install prompt for the web app: held back until Install is clicked on the card at the top of the
    // settings pane. The card shows only while Chrome says the page is installable, and the X hides it for good.
    let installPrompt = null;
    function syncInstallCard() {
        const card = document.getElementById('elm-install-card');
        if (card) card.hidden = !installPrompt || lsGet('elm_install_dismissed') === 'true';
    }
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; syncInstallCard(); console.log('[elm2] Chrome offered to install the page as an app (Settings, top)'); });
    window.addEventListener('appinstalled', () => { installPrompt = null; syncInstallCard(); });
    // Element451 ships no web app manifest, so Chrome never offers the install. When the page has none, the script adds one
    // (name, the CSUSB logo on the header orange as the icon, start page, standalone window); Chrome then offers the install as it
    // would for any web app. If the page's security policy (manifest-src / default-src) refuses it, the console says so and nothing changes.
    // The logo is stored as a 256 x 175 greyscale PNG (white = the logo's ink) and drawn white on the orange.
    const CSUSB_MARK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAACvCAAAAAA3JF81AAA7Q0lEQVR42u19B3hU1bb/XnufMy2Z9EJICEUINVSpotK7BbsIoij2a/lfn+8+9Xot95VbLc8GooiIXUB6U6SjtNA7BFJJm2QmmXbO3vv/7X3OJJMwCUGCl/u9O16+60fizJzf3nvttX7rt9YCdHlfgDgCTIDpCGEO4i+wYreqVsVitXEkfsoR0ry67qdajcY5QoghzomCOOUMXfYXXN43B0CccyCIgdUWZbfabFarLSrWbrGrFruDIfkLCAU9WjCo+Str/AF/0F/j8/qCHHGOuPwx/+cEAMTaYvGHqBbVGpOclJqUkBjvdKgKIUAwKIpYf4Q4IEYpp0ynuuZze1xlpedKytz+INWCjIPcFJcPhMsGAADmDGEEjuT0NqnxCfGxzujoaLuNYPNTG36yXHJEue6t8bjdHk9ZWVlhfrGHiW2g6Iz/EwAgz7uxqiC3b1RcfEx864x27VJjHQRjDJwzxgiWvxH+4dz4I448Npaccb+r6MzpvHMVlRWVXiYMCfDLgUJLAyB2vvh3bLc7YtpmZbVLjrFb7RZh6UAcaLmgET9ZWsTavxXGMeD3B3wlp06cyHXV+LwUIc6hxc8CtNS7hL4YEGH0rMkdu3RolZCaEqvIB6cMYfH/YGwRfv4n1z2YWGfOEcESE81dWlJRmnvsWIGPiv+SM+BXrA0AAMaRGteqdWabbl3S7RgDpQgImBuDwwU/L/zhGOeUY4Vzpp07cvREQX5Rmc6RgmlLHoUWBAA4YKxaba169O+b4bRZsGEREEamtTeNQ+M2PWQXQj/mjHOCubgPAz7/uZxdOYUerw6sJTcBXPJTh/4NE4qV6Pa9unZonZ5oQcAZBQxYLLvxe8w4/WAcAWHqjB8ZJ998ePn8YNz/od+kDMSNSV3FefmH9pysClJhKFsIhEsFACOxHICBImxt2+GqLn06OAlhIE++CZC8ETjiTGxdgoWDANKgMajbPHKPcMPQA4gbo97nMM4x8KA398DBE6dzPUx8ImsJEOBST720zABIjYrvdM2QTjF24PLQ196L4iADBlS32EzXNWnThW0EAMCIIaIQoogLUniOAj3GAGFca1+NuxExzXNm++bDpe4gkUfjSrABYqmJtf21AzqmJ9s5ZhrGpPZWlCeZcbGiVJwCPRD0VbvdbneAcq57dUCYKCrhKCrW4UiIdkRZCMbixmCMixhCvgGY70U5IoizsrxTOzYc91PM9fAL+B9kA8TqKcmdu3Tv3ylKQWKxce1bM64jjLHY1rrXU17pqan21sg/NTUBnSHm0wCQAADA6rRaY6Iczhi7w+mMiYlzWuWtScVHQJinoXPCwXdqz74Dh8/pHCPjRoBfHwADdAKIKUmZfUf0SrBj8+o2vi8TO1n4dtxb7fP5KkrO5RcUV7qDjFMmXtL5o+ZXwMJnxkCEu6jY4lJatW7TKiHK7oh2qMKacCYPhTxBDCEGTAu6D/3w85kSPwoFC/+gHYAxsrQfNbJTK6dwUaSfb55ajihGnLNA4bFjZwvKq2v8Xl+AifhPRnnmnq1dOdM34jKCtNgdDrstIT2jY6eMOIIx56h2X8nrAzhwf+mpn1fuq+GM/aNsgLjiUHRW76sHZ1nEFSee11gnEQUB4lrZuaLiooKzeaUuzXhQcQWIJwh5MjzsS8iNIP7HqLGrSVRcm8yMtLRWrVLtBCONK8S4EMSxY+JSKNy6ZdcxF1NqbcGvCYA42hCd3nX4tZlRWFzbgLl5YQl/kHkrXSVHjp3MLQ/qQWY8d/jK17NaYSfY+AGYcQNRLDGt23fukpGc4FQRBh0w5sYviSsEgoU7ftidV0XlWftltvCXA0A4JPYZ379tgio2Lhh729iiNOirOLx7f0GVu8YvF1uGeM0+q4AM91F4O4gQhzM2MatXzw7RKgkFFMKD4IIvotUFu1dtLdcZ/XV3AADRUVT34UN7JxOxFw0XTsS6nCDkzz18Ivfs8cIA4oSI6w9oI94javrv5XKLUJjEtm3fsUOnTmnAdRCXrHQ+ENcQQRX7tm7a42LKL7QF8MuenyFr634TR6YSjiXxY4TznHCmlecf37nrqJvJo0ov8ZKVhl/uH2xL79u3V2ZqtHQ8TVsrthWwyq2Lfz5bjaS3+esAgDGK7jXpug6xhHOCjOcXdz0gv+vU5m1nyjw+yYVC7apcShwvAKDiMDhjU3oO75dos2AIBQ8cCX+4+tS2pfsrgvyXXIjwC1aEMKXdyBH90xSdK8IPMplPhgK5OXuOnMj3CV/2Etf+/EBbnAWS0DWrS7/sWMyo5JVM04Jp2e5ta/YHFMp+hR0AiMdkj7+hnRVIbahLGSbcdfbYji1HahjCIqS5HOwVYErUtCGDu7dPVnGIURa7j+Fg4Yple8sYGF7C5QWAJA+5a0iiwgznRH4kZ0gr3rJqb5FH5+H0UMsnGTDDTmfn0WM62LiKTHJN2gLm3vvV6kIaohcvFwBAuK3LuJG9Yo0YSJpiyjFo57Zu2XO4ChmrfxlfiqDE7O179B/SORqYAibDyCnCvkM/rt7txvrFWZ2LtQEoacDE0ekql16v/AgdYb3w0I4N+z06Qbrwgi5zJocwDGqb6wd37xCLpYtlxNCUsYpNSzYVctSAV2oBAMy3A8yUxJH39IsjwEyqhzME1Ht67fKjlRoXsdnlz2UZEQOJbTVo0sBESTcaZ44xBDUHP1tSrGPa0gCYL4JIh4k394xm0vaJP8B0rOd+v2nfGR/CnKNf6YXFQVOTugwe2zNa5N2QaYoR8R1bvnR/AC7CKWreDjD977jscTd0lNtf8kDS/Lly1q89FACgv9rj1yaecNp1Ywa2sbIQ6QzCFS1e+d3PLgVpzSUJmg8ARrFD7xiSagEZ6Qm6g3HwF25anFMeZAj9us8v3T5MorLGjekYqwA34nDBKbKybd9sLKfycPIWPAKAUdL1dw+NR7oaSm5Qij07l20+Uc0x4r/y84fCcVtqn/Ej043UgwBAWOCq/YuWnCGMtiQAoDKeMfaWgdFI2l3pdOuEnt64alMFvlRKoqk80wW4SMyQvdeYEdkxvNYnQBTR/V8vOcFAZJZbCgBCUMYtd3S2kTCuW/Od+m7ZCS/n/PKk63izEhJYsaRcf0u/BMVAQLqhTDuz6IuTGuMtZwMIZN59c1crIxAClbOqXd/+kBfEkrbk/xAAxEnEwHFivxtHtRFhufTMgFGgucvnH9Z5c9InzQAAI6R2u3Vye9XgIqTni1HRxqUbSlBLL79x3xCko2bE90biDTiP6j1+QpaFEzM44AzouSUL9gSJzi8NAJP5Rbjz9DuSFMVMawtOL1jww9e7qoXbCy0t3xCbjKhM4wbPdaEnkGScNXPsrT3sMq9isIaMly2cdyDYjKsALmiNMMadpt/chgA29z9n3Hdg+bojnpaOeQ14MUa21HaBE5VUJI6a49OLvFSrQXcOjjMR4MIn4gUr5u3T6KUBIO0f4O5339QWGWkr+fjIu33xujxNYt2C7q1JDFOl9dX9O2r7thysRJgi3rzLDMdcc8fYRCYDVCYzCTx/xSd7g+xSjSDhaudpdyeTkLZBhP6+PbO/L9fNvEeL3nwCgfgOgyb1cELJhuU7i7ULe1hgUAAYbAMeGBUvuFrEDEaVlX+7YJ+XXCA6hQvdf/yq+2/PELk6wcpwDjoL7Jy7rpS1vPGTTr6aMnxCdroDI911cv2Sw16hqWmG3QRMcVSv+8fGKWrommaInVv+4QFNkFVNwNg0ABhw2zvu6YCIiP/k8aLYtemL9RWXQ8IIGOG0foMGdo8TXxlwMG/Lj9tyNdJMP4sg24A7xmQotSoMHaG8xfMPUpmF/2UAAJC0ydO7YMPLAJHu41Ub527ytLBGhZu+fWK7weN7xShmNpTqvkMr1x9xM8x4cxgOApZed9+QIUlU8dsMkJb3xYJTGjS1B6DJJeGpN03NtnHVQFUsRc3GD7Z6OG3Jmw+Mu5arSddN6Nc6SihrwMgy4EDhrq82V3IqvY0LWUOMkK3bfTcnKWZ0KKgK7eTXn5/lOmsiGdHU0uCUUTMGWBA3HUCuYc/aTzdVK1Rv8d0PPL7v8CHdYxGFkJSSUU5QzY7Va44FCGXN8DcxMGuPKZPTdQsYthEo58fmf3eKNqGvg6YQdQ6777oYwFKxw8UJqN44e0s1F4ehZR+fQcxV/UYOSVS4zH0Z30roZTjST65et6+UN49vwJj0nDEpFYzUibRZwZx5y0po4+cHmjAAjqunjk/mxPCxOaI8uH3WOrfg4Vs0/AWkqIn9JgzMcIKkd8L0o+IW1MtyvvuhkOrNOXWAka3PzIkxCJtRG9PBs+nT792N4weNH0y14yM3pxqiJvlluL5r3pJSTHmLRj/icrV1m3Rd10Qj0gbOoU4uiniQgPfIqm+Pas1xOwVJbBs8c7wNTAQ415l73awcL73YWwAjaHP7jI5iSYQATDgWgROfLCygLSvUFIfL1iZ7xLh0hRtiKagL7SXSDFFM85Ys31epQ7PSHuAY+vjgWGwoc8VlCEWLPj6gN9sGmKcFk4SJj/QQASAWwR9nFJ34+usT2i9NP/JIe0woLJS4TmNGdYoDwgEirYZ4ZkZLf1q4vTjAm+N6AkSNmjnQScCM0xhnZ2Z/XUAbCdogsk8GKGb4fcOiReobG3kHWrDk0wPBX/L4Yjsaqo96pkg611xpM2JkvwwL5wR4xO3IQHK87r1rVx7WUTOsLwBPuXFqf5txkgyZ6e6PF7vEk9DmHgEAJfs3k5xIMRNATFe8i2bt9v+S3Q+mVBQakgcYKMT1GTahq1VkGcK2fv0dIAk4nQRPrViW48HNcEGB4NbT7k/niqlLAc59P76zzcNxpNsLGuGc291991VCr2nuIk73vLHSi+jFrz+3xkfz6mAgYGRRwvYhAWvagFsGpCiMY9K0SyrpXtfmT7a7g82IDglT+86YlATYjN84Z+dWzsmJXIIU8XMJdk54ItsQbkrNk45Ozvq2hF30/Q+ALB3H9NVOnT2T5/IL/wm4SVRhhOP7jhnSKYZwGcQ2DYB0bKt2L1p3JtgcK4QdQ54eagutn0ib5X74bYHGmwcAALcPfGSMk9chqBV8OzsX0Yu9ADDi9j43TOhAy4ry8otLCwpL3TrihmwU2TsNHjEwlYhfwhcKSsU+powEDi5ddSiAdX5hMxB7y8yeKlKkYWHiCtv+4Up3JElhhE/GCuv42JRYZKw/U7iGq757Z9/Fp34AYUe/qWNSOSJM1wJVJ/YdOFHmrfbqQBCP7XbLjemEqdAcViYkA9CL13yZ4xapuQvsRYxS7r8vk4tKFSFh4RS8i9/aT5tlAwAg5cbpfQiSHKDU5ge3z1nmwazZVi+k7UEJo+8YmAQaVsQqsGBVWcW5k4eOnfVTSBs7oUcri45kmNEsalrq7fWy7d/+WCorC5skjwEpve69LQmZp0D4sSc/W5DbQJ0Z+RrEANc8eW0MQaaokSI4OfvbwotSnxjMHM4Yd+uAaC5TaSKUFjAESnLPnCkos/Qa08XGQt5K8wAQLCmH6p+WrzolJXKNAyCeENuvf2qQ3UgZSVciuPPttV7KLwgA5qTNvfelG4o8LgOfymVv7+UXS4FgpradfFdHOwia0yyIYlJLEQhWnlMzE0Gsfm0lSbO2gPzHf+qbpac8POSvRAKAUPEc6ZNndMNCzSyZPA7Fyz7J8Z+nXjgfABRzy2+6KMICgBHz+De9tcV98QaAdJh2d2vVoFKxGZqJEiBgwIPIgnWhceEXk5/nBunPilYvyPEaKXBodAcgC2Q8fXc0qMZ2pBzRgo8+Pqc09OXO+3zF3vOJG2y6Ypa9Il0v+OgDF79o6Y+t+223t+XClaqf7ZOFUIRRxZSB44t4T0HLMQ3IubXLN5fwCwQGClPHPDYodJcJh0jb8O7GmoZHGc5z29pNvauDGir/E9zqio9+0i9Okg+IR2ffeWO66eDUBgPmtWzkcYUvEBb5NW8LyECcoYqfF23M0y4UlKutbp3ZSTIM8rszVrRk9iHW4BBAQ15NGfbMQIuKTQ0aZWz3G2s8iDXC5YeEUg12P4/pN214qgipoPFrre4dmg1AKDCnNae+W3wi2HRsBBj3/s0EJzYCOnEM9AP/u9SN6u8cqH9yiHrV3VPTKZZpYFntk/f5vBOREwDiABMiItZwjhAwZixx2J3D4xgijdUJ8ktQaQuTrhN0dPXCXUFF401eRTFjnrpaEWX74rsyhlwr3v+ZmUH3eQBI6p87bn2kp82s+WJIB23Vm7v8TXgdxgGTzy1IU+F3IJQ0cspQO6otk27pl7xTWMnar7a5m3ROAfPWT0xLEtvQVLTw07M+ctdfTmgQBLR75vaYkASRIa6fmfVJRWNcDCBiiyM+jemUiqIW8QkilZo+7vY+TooJ5penNt24VGnVjnkbyllTLiFGtutnXheDQzw5JdWr39np443aAIDUG2b2JMzcuoxBxfJ39+iNoIwxTRh8XUJFqausrKyiSpP3lMLIVTffmG2X73H5AJDKyOpdC1efoY0YAjN3nnTHY+2wioxyTIpo4ZdzTqNwOwj1V7T/s6PttaEZp/zw3xbWNM5CRw95YHh00F1SUlJUWFzlra6u9nqh7eR7rxLhndQwXhYEZJ0UMI2w/V+uPiF9m/PXyLTMMOg/BkXbzBtEZxj99NomptNIAAAwnHjTb7OYTMxI+T8rX/H23vNvf+PTCLdfO314gjABuhYMBr3ukvyi/DzLyPFXqZgzDJe3PYf0bbSza7/JqeZNcN489bb7eqrc1FBxjs9+9PlpCnXSEQh3XpUhMyfEGdyc2DCc7npndSWL7Ghh5Ox3z9gUWd5pMC806PFUVilt06zygsfo8r6EKFChBZsWb3ZBo4EKYNzjqclRMvVklGvVbH9vVSAyAAqNuu+xq2oddM5ZxbdvnoTzTYCMNXjM1XeOaq2Y5kUsAiZMmA2MDeMHlxsA4zJwbV20vhA1xlUBoQl3P9RRBTC1zToUffRBCavLOYfvAMh65rZYyc/JFcX+nXMXV0auQ8FIHTBtQjIY55xxqD13hkbhshnABs4UQ8x7eMGiYi7LqCIZKm7vcf+dMYBwKKL2rp+12VN3FYbZAJ4weUYfGzf4Ga4zxTV37ikt4htjsHSdelOmrBKt8/M5GFGv3GCX+/kNRkDYP++xJd+c0BuLVjF23PS7TkYZNpfa7sIF7xVidv4OwCj7t2PjVBSSnzN65H+W+lAkpRkGS7fbbuqgGI2CwoIk6awbst1fAQBB2ouUpX5m8Xf7vI2U0BIO/Z4cFadAbUwU+OG/d+mRALBP+PceWEhMZPMDwstWvJ0TMS0N3Nr1zsmZFoPaD3dvQ3FOqDfC5T4ERpBDadH3n+6v4pErFQBSJj7Yh3DFOKEc6Ik5XxedB4BCSdb0e1IFbSPR1QjdN+u7skZMa7sp97QFEvmi55ff/jUIkpmgzD/f6MKGlgQahma463M3WpFimjbE3N+/s63WfzK/K1aDtvG/7WWV9eDiKXTwrvjz/ohEKJB2k+/sRmR/jH/8SxLGFHs3Lt5whuEIInHALOGR6W2JuVuB6fTUG1/WhCj+UK8HRU+5/6kkkaA070D97MezyiNKrEjmLXd1sQIAwJUAgNFZgtfsW7TybJA3lELIbh22YTPHOJhZ1881perj907z+jsAkHL1zFujKCZmKgTXrPtgfaABCSSq1jGk3vRAF1m7eCU8v3EIEKfEe3zNov0BHuErA249/dFkqaSVHT1I4MfZq331bQBmsdOmd7NyHKp/x+fe+yQf9AhcZ6ubpvVRgFxBz29WDPHCFQt3NMweSgC4fcKz2RbFvOAY14s+e7PUrO6CUJ4y84Vbo1UZwRlhwME/LfUR/Ty3AiWPnXG1FdU1yrhiQOAMlX4/f7un4XUontCSPePGVGLeTVzjbNWLR0yhLxh3F4Gr/3A9EevKDJWha8WsXVrDOigMEDP6od5ODAjgSgMAMUTLt8zfUt2g85x4HiV+zJO9MSIh8RXs+Ov3HjNclIlKjhNveKI75iYAHNHD7y8tYucBwBLG3tffTgggdKUBIKMjqNq2aF1Bw0OAkALZz4+zCqfIKPVDZz6ff5ybRC1wpHDe67GJKQYTLh4f6Pf/uSsY3uJCxj88dtijQ1WM4Qp8fDPUCeZ8uiaXIV6XMpDUJU17cmoyARmjilWt+enP67mMoOSTqBxueL67gk1NBWLI/c3/nGmYDMcQNfzBa6LJlfn4xh6gSDuyeNFJcQrC/ULMYm56sJ+Nm+oxRvm51z4NShsvn0Xhsfc9m8JNABjDwSPzPnU1oAIxih0x9dpYRBBCVyoEnFKiH1+3eJ8bhUycuYhq90duSWCmeIxp4Ht3dr6ZW5JUWKeH749mIXiYWrX8g58DYRBKZj1u2IzBUYqRzbxSARB3gV62atH2Kkzrp0Dj738s02xmKfhhbfms7TVguu2ERo96+HprKLLTNcu5WbNKUVj2USidokc90d9S2yPtCgVAMrng2vrJOg82q8YMdpRbJj7bBxOj3wnnlB774PMKbOSYAdO0GQ9kmlyo4MLxode/8tf6CVxUDaC4sfcMcQg5Lr5SLUAIA46456evV5cgFAwjvki/GTckQUj3y7j7i7+cVXQDAMI6/u42h7EBBL2Gvave3qqH4AEEVHG2H3DzQIeIFBgA4lfs45t+LHgPLF5/wqMb2Rojgksd/0QPnatm2QNna1/OAbPoC/DVLw0HI5ErqdNjHy4qoAbbJxKL2B7ffdKwdKvYCJLtvqIBkC6RTovWLT7oCgiSKhQU9/rtOLto8SyPAFN+/ssPNaHDHD3mt70MKosTwFrewgVHNdniVjbxsib1HdQzO40FVSJ8jSv7BBhPy3SFFOfs2rKvnHIzd4cgYeT0a6I50mRaHuHjc78qCAHQcfqUNjKHzBB1l+b+tHq/3zB92B6XkpHZvm+XGAvIlgGcY37lP780eyzo2r3jcH5xmdeggAHHDZvYLTXRJulRzCtWvLUHAZNMWc+Zw+IIopQG/VV5+3YdLzMkoYrVmdauc49O8TYQTjIR7fsQvvI3gNAUcsJ10DxnD+YcLvb4DZ8AYtr16d2plUPBChAa2P369lBXz8xr2jut1B/wuiurykvLzewhjk5LS4hJTIzFQY3Lljkc/RPsf1OxAFzHFuKrKC0vz8sPmE6xkpAaF58Q63BYiR4sXHMSTO5SjbFbVRoIBHyiEQjhZj+76FaJiqYFgqKPHUMI/jmevi505zoHi8WmFxcFQwyxOAyK3Wq3qVrQX+U3lxRMKTPUNugyiVKR4deZDBevYO+nUQSEKA0rmGtaSI0iGhHJpq2yAIKfJ9IyhO3n2ZPa6sR/qufnJj8dxn0a/SoZrysKCAFgOrzn54Fr34D/8+0AjlBj8xnCe6Gbz8kjQdCgCTr80z0/5w0rVsy2pXUdt5qqG+To/8AL0P/x178A+BcA/wLgXwD8C4CmLkHgjRd/1n+XMC4eXU7SBDhqwbad0KzPu7hvd7nXjP/rCNTfdy0MADRwHFGk4KieU30FuIzN+wqRDiY08ltgDENhjGGiCEk2bao8Q05FwVwXbIKQqYh/Wnbf1lkXMYhBvj82yiCabGcH/EIwQCOQmLNPOJMzM5gxEiBy5whjtJbgFOUUGZCNHWU7p7o6X6innWpOTxveyM8FT03kQxOzpXGE0qEQ04PqZJ7QyNtGAkDMiRPPD5wohDOdGp8jemmGyfNrrwmBj5DWACEKkvNjDD0eqddsAYePmWpE1YhNfZ3B5EbYrlgoUUVPB5Vg0INMUuBcFh+FF1WLr1TXczn0WFLCfl4LgvMLJwljQJxJcbGxDmK1qZz5fUG/11fpqaoOhnX2MgpMZA08UuKSE+McNrtFRZo/EAjSGpfL5TanKYnfIpiGbQHOFTiv0Z34gnpt+9ba7vFhlo4IUGzOpIQku81hISjoE1Maq93lVR6dQ+j9QLZ7DwEAitECBemUcZMjMSUkZiUsNKSRRBmIo1XXrm3btE6QUijOWY278lx+YX5Bvsvv1+s2gOx4wrA9tm3Xzh1ap0apGIRc2lvjL8/NPXmiWI7JM9qRxMc7auW5QrJd5jlPfYksKXEKFtOFZEoCaVUVfhbW1Fi8kSO5fVaXThmxDkVO32Ner7/i7LHT+cWlntBHAbLGJVmp2fgQ7FE2mc6mgZqaGl9QDwSYuckwj8AHEEKJs2OfnpnJCc5oC67b7bqv2lPjqSg9sPp0mGoAI4xjuw7MTk+Kc0aFzYbigWq3y120erXLfGY1a9JAe4hSY7x0zfclDXc4cGufG7vaRV20pN61Yyu3Vod/NUBRnYf2zkiIj7cBmK2hALGg2+2uKVy+pDq0ecCSdXM/uzzFYgeINgryt4OBYMBTdPbosQot/HzVA4AwJalbdnav9lFCBcJCaSBR/ApCisa9P/9pMwNay6BBTNeB/fu0sYlDp1M5DAILWyAFi65575wN0avpo6f0tYZyCu5Vn+ysOr+EVek46a7ORJxzzBHN/2ahFL3Vgh3VZUD/vm3tHBFKxT7hxnQqmeoqm/vXSqF/lkJ+kj5pancbb6hYleLHyoLT+/cfyNNRpHoB0ae33aDx2fE2YpCBRrmoLH2Vbfp0BAdeWkOBhuwUSe0/eWiCTeGmYkAOyTLpUwquebNOh3YAibt1Zgciy7eQ9+c3N4sxS+cZHyX9sVtTkCIaVjP32rcP6HWlLaDE9Zs8PMlGRE22IV0RH0qEJeI6uOb+zRUSgIsOGlPu7igOs2SzoXbskajoCgZ8J1asO+nmIf1TGOOHWfSoyf0zLBiHWl3wWkMvRwZpCB/4/RrR5VCeIYbSJt7WL95o8iGFI+JTpNmgCGlKxdw5ueY9QBhc/fCYZPmu9NiCL/MbViLKDiLMPmnGYLtM7wYPfrK4FIe6CQKH1uNv7Rcvi7CZ0Us7ZE85oAByzXtdJPu5KQxU+/9mgk03pMzc0P5SUU8t5cLIX7Tj0w3VdQDUNnO0tB9+Q794oovGAcxIKYZGaIodTjCieO+La5CpLQJIuvGePnbj0blWkV/i8lPFao9OSktSMKVq5bz3T4dqbomScc/0tmIWBNBtf9ns0yLego4uD90ZTQkKKr5V/7vXp9f6PpA2/t5edqZbBYSBsoKKqhqd2C3O5LQkFXhAcX381/I6QYuC0x5/OFoXwncu0n1Biix2myJHMsjrvHrdvA3VEDKCIQCiu4y/uYNFbFPGFE6D1TU+n87FKDCLPSpKmDCmK/tfWmWIqxBAwqjpg6KEO4KQr/jU/kNniryM2KJj23XtkpaWgKDi0/dP0VCFDcTd9XgWR1gHuv6VXTxihQvGGY88GEcVFFA9X/4tt7aPIIbY8fcOsoJCCeK+4lM5R4tKKoOqw5HQtltWWmo84PJ6AKg09tFnY3VMGASOnqr2VHNui09JSEp0YmlgmV695p0cPwvbAWL7DbhtTKbKzEFvWuXJQ7lFpV6GQImKT2vbvkMrC+ZM3ff7NSYAWO3/5IgYOUmF+w8s31TgrpFNXLElOiYh6/prW1mr5r+XS2vDV9vk53owRHTQV79wGLPI5S3JDz+epKsoSNwf/f0cDqGElV5Pj4umIjsPgZylP+VX+oKirRS2OGPjOwwfmuaoqA+AHjXzhXiNYJ1UzvrOT/2cKxZ7Qvdr+yfIZBel+OyiTw6G+wGYW3vee2NroBhzHWP/sZwjx88Uun1GWtka1zoto1PnrumE7vrD9/IIyE5bj2YaSbOqbUvXnqEIqbI8VbxfdLerB10b88nr+ax2Eq9l0vO9KBAN9GW/Ox25abCqO+9/LlVXwa9U/u8bNUQzE1Ik9dZHOjGuir7hO75aV0hl0TLTpbvr6NFvwGjrh3+q4mEAOKY/34oS7LOWvjhfN3UgJCn7+uuzY2Q9nMZP/mmhzmmdTI70uOfGTEVemDRYsnfdxjzR9MYoiGMMFEWN7zLo6rbpJ19ZI0qlRa/NkY9d55DTZLSds9aXU85DPAUWjYGiekzpu+bDPBZqAI3I2N/3ZUCCWF/6bH5kACy6Y9oLrTQFB5TKv7/pV7SQszH0maFOIe/hwb3vr3CB2V8RjMmM2N753n7L33OhsCNgu+fFdEbAayt/+dMgDppduyytxkzpHcUw6Eypem92EWW1kYzSbsqUDKGhYsCqj6z+/kSlxswRR9K2C0c1KjE9e4zyliGwJNx2/1OZXBVFGoVfzc6V/RxCzVOkssbau2/J9kLdBEDB7LrXBhgAfPdsoRpxApOFWae92CqoSgDe8hMTALDe+R+ZXBX6jLyFs48hXNc0XPZ5xZbsAQXr3XW+jUptU15M5wT5bGUvfxogGkdS14FJ5s13ZouwlWH/yve3hWRywFHy7Q90x6LdAUOe7Ys2nAmIEXfhtXVyaZXkHs5dZ7khO0t+6oEkXQGK/T99sNLdsFxHNHdMwpU1oedUsX7NHwczIDr4v36xSI1Y6WihtmkvpgUVHFBdYQCQlIcfTaAYKNE3v7/aHR7OytsTU1sSKw1zLCy6dcrvMxhBfmvJy/N0Egw5GgR3efhuhwwWtJw5i2U9iHg2bBvwzChV9JrgvGb7/LUV5no29JMwk4MkjEuj89O3xekK58S1ZNaeYL3wEDWIRMMAUDRcveCPxZF3gE0TAGgKBFTX397UsGa8m9r50btjKUaU+L99K4eGJbXDviKvB6Tlrj+0YRgFLSWvzK0FACGVOe99thVXhEzs9IfzShRqAIC633tLplBSc1q9a/6aMrGvIxTMynPETQpI6fPkxBiKEVMqvnz/MEWNZFYjAOBZ8FrJRQCAkK3XYzfGMMJ1xf/5X4/T82ir89iA+gBQHAaA/Ybfdlekm5v/4QfFJgBgufmZ7qoqa8UOzVlyDoHOI9MHGIt2NBIA68DHxsZQzKniWvjuAXohOqYWAB08C/54rhEAdOu9L5gA/P0NLbRyjv6PjYtmhFPi/+r1QxHGCEEDVq4JAKwjnx5glwf6+Jz5oR2gdnxoSjwnoid7/rcfnDQG3DVKyJgfZxnw+LgYBoiSmh9mbfThC3Qxbw4AYA0H4M1gCAD7gEfHxlCFMxJY8+5mL+IX4t0t1HL3H9K5BODVj3Ss1QFgG/1MP6to4kq3zVnmkjaAsPi7HuyqADDd4vvu3d3+JpoYQ52GAHd/anKcLogO/cRn84vwBRpN1QGA3Qv+eM5CLwIAS9dHb4unouCFHvt8fqEZysIFAQAQAMzV6gCwMMftz16FCFDwL/pgl1eup8rbv3iDQ7a5gtPvLihvXst8QK2fnp6gy2uw+sd3tgdQ0y3eLgEADCmPP5hEFdEFxbvpzW1+RC9AskoAMhhAUC195eM6AEBBKQ88kaCrnIHr7Y/OyRpywLYhvx9ImMop9qyevc3XvJ5pmEfPfFzKzzmnRcu/21PBmuw1LwEYxEDVwf3ZxQFAkG36/8ukFuFm4sJlC3MqGEFNdhdVmQQAQcBa+vK8WgAw4fYhj4yxItCRf9/rK/3S1wZIu+3hTphjpKln3/qmsJk9IzG3jP/NABsjgqbUy7Z8+1OJUNg12nDMAIBilaLmAhBQgiFPcNRzV6sWyZdqZRsX7iiiqMlzIAB4OZ1hCKhlr3wsr0FRV4zB1mPaDalC8M4Of/HtKSrXGiD7qUkJWMprc174MdjcTAvgTtOmZsjQmXNUue/HlYf9XMzCjjxx6xIAAARZD9yejkSHXwrgytmw8nAAoSZ6ztcBoFS8Mk8jmvD2KMeW3lMmpss47Nx3s4+ZbAvg617pT4RrwAI//mEvb/bMBIga8cwgLKeqco6CeRu2HhFTMRppdXgJACCkOK5/ZgjmBMvBvf4zW7ftO+lhrNHhZiYAAAFL2UvzdEE2izbBmVnDR7YmiHHt7NrF270h/Zx646tZmoo5sMJF75xs/tAMgA733NWeGI3XOWWe/B0bDha69Mjph0sCgPDM6VPaYU6kR6/r/sJNG44UV2rsAkcAaWr5n78IAlVUiyWh28C+GTEEs2pXwaYlB32hHQTR055roxHCgB6c9+W5Zk70kIGSteP9dyTLYkTRoQfrFQWHN2/N9RmTclsSAEDWrPvvTMAGAAxALy04tmVbro+ajUQaup0mAJyRmpWb/Bw7nAnJqcmtxFAypB3esOXQWW9tYgAyHpiZJoIa0H56b1XVRWTrCCOD7h+TiuWwIzHXCvOao7t37zvuoog0HHh3SQDIgpcHxmRAQBXWmlKmKP4DO3IOHndRgPMNbwgAiggvKdKQ4nA4HSpClGDOfHuWrDwdZLUjFyDrwXuTKcaaEtjw1saai0pYEkf2HaPa2oT6HnMKhFKqlW3/4WBhWaBhT5NLA0Cc1OxpozMtBHEMVJb9aP6Sn388VFgaFEPeWWQjKFsyI7MYEgy+NlhybNe+40XlQaOvHkD3mVOSdAGAf+3ftwcvKmGLwdpx2E09o7HRFxsow5i78nN3bjxa1aDZ3yUDgCydRt7UMwpkARfIyhWtqvTUTz+cqNaIJKLqTkEIACwrB0BMKWcMYWLkbWnAXXpyx/rjHjkmncPAmTeLYFsn/pV/26FfVBobgJPUISMHdLIDF2QaNhqPBvL27tuzu0wc2FoQLhkAwlDra64Z0jEKjL7EsrwR/Lm7cnL2u5gZpDUEgBsmoy5BzMQYJ8SZ9+yujZtzgyAqRkY8NDZGUPrYv/qvO7SLFcQQZmk3fFxWSoxwiCRDLEGu+mnRzqKqsJb2l2oD5EAt0nrCuC5JUYK2kXp3kYjRy7et2nnGXe9OrL0GEVB3FWAqxq4pRLFE2YxByaK95vEvF53QAFMYPXO0CcC617cFLla3IFQUCW17Xj8gxaYalbmCqNN5Tf6+NRsL65rxXyIARtoPSFK73sP7JtgJU4iR6wVEq/P3r95SpNEIAFDi3bCxGnwejRGn05neITPRaTOuadCPrfziAMUMRs8c4xSOEr54IygNIaYIx3fr2aVn12hFdgkXYShXedXBH5ftC/KGsYABQERK7AIAyFQ8Sereq2uPjrGCHZDtihkizHNww8o9Ac7PA0BTy96Z5yN+P2PYarUnpKV36tc7FsvsCARPffH1Kcph2AMT4wThhgM7Plju+iXqHMCI2FpdM7Rrm3gLlq20GAeN4+KV83O82CCLlTBG6LM/FkdkhZuyAbV4IxyV3m9odkaiCI4k/cp0wotXf7anrnN4mCdY8tpHlASNDumAiZo4+KarM6wivcZp8ND8zysw9H3g9iQqJlXphz75rOSXqK6klcHO5KyhIzraMFLMPjSIulbP3hMw2LIWAkCkjoHYk7OGjWxvJaCYvaGwVrHxw23eCACUvjyXYc3kJ0WOz9715puuUkU0p2H/uv/cy6Hjg/cJP0BMZ/vivbMXOz8tNCNMOEL2zB69+/ROIpSr0mVlStmSubsDcg+oLbQDxJljDNnbZmf3zE61iJnvCJDGsXvd7K1+M5SvBcAkRbVQElC4K0q3O2/uoBhNio+/tfAcpM54LI2K3grcs+K/D6OL7KBd5+6I1KMltc91Pa9KUUVIRDjXScGCT05IhyOcEruUHWBMgAQGamLP6/tlpVhkKa8YfFAxf84J0wUPA6D05blhlJhInVNrr6m3J0kFDXOveWMnOKb+LlNXhCQB7fzDRvrL5yeLiixii8uaMLq9XeaWMcOB/R9+Xi0C0HBa/LPXihs1grWscCMA8Fq7w20pnceObG83e8DzwN65X3qIpCYb7IAwAGSKzD78hd4i6UU1fPS/FoFy0ytddAUjrisn//Sd6xJmSGEuZoVasgaMGZZo2AVdD371n3kQDkAQ+754ueiXAlD3WQoEubX9kDHXiUkaDAELepe+claRxFx9ACjWUJiSDgjK+reJcRgjTbfmvfkxkOtfHGKMksdlX3x8IIgu5SV8Dx7dd+qYVKkp0RH88D87ArQOAKLhwLfPF0Y+Aiq13ftCK01tBgBSDcYgpv8to9uonDOiYb7x5Z+kaLAeAK9+FEaLmxNKW912f2cFsE4thXPmAM5+4uYEIzaie99a4sGXNkdU5Bms2Q/dECdUTRT4wdnfFXEDgNeMHaB991yhRY+001Rqv/eFVM3SLAAkV4Zs3WZMjhe9szUE+95a5pKhsRIOQDgrbB6i6GufHGqnFqqrpZ/OBki/5YGuXPYDJa457+TDpY5SxIpmm/TgELsQHQDL/eyT00IYiOk1fxxMBQD6kufyrDTSFhA74EWZHW4WAAgUTu3jZw50IoQ1jE58/MXZCwIgIFD7PjvOTlWuk4pvZwFYBz4/DESPIQp089trvZLZbDokqJ0QyiPprDHC6Xf+pjUTlzY/98WcYzISZxIAomF9+X+cVCM2hFaZ9d7ftwo2GwAihDwZdz1wFZPXeO5X82RzpKYBEB5lr+dusGuq4DIXzgaL1ubZqU4j88fKv3vrKNBmTWptXCQOBJPR/92ZycESRV/NOYKF30qveW0wcEJBX/fqroj+FhBku+/51CAhDRmhRjpbiyFooIx8YYBoaA3o9OcLjrEL7gAARvr82yRb0EKF1ZsDmMVOeqivzRhcTQ/OWlqqswsqtlFTsw1AYXzofw8QRBHiufM/zRWxGNABLw0nhkjqTz9GDroIin/w6eTzdkCjQAMToUj/l0YhUCigYx9/kc+acQSQ7ZqnRlh1VWdq4fvzRG6w9cPTk6jFGCj+06z13qa9QbMZFUDjzYyBD3j1enk98YOzlkgjCLT38+MsAgB24P2lJTySrQVL+kMPxgdVCCr1dwBu9HImwPu8OA5hRUdw8N2F5Q1sgFr66lyNBBvgljDxkT6Kruq69cz/LABxfU98vhcnIpDTsO/r2Qe89Y86qi95ly0bCdZN4TTw83TqWA0O+PNg2ZqPbv77xmqGxSTgHk/f4pSxeMny2TkcnU/pArYNfnCCg2EIqhWvv2FIZIBj0dRPykAbQi6sLIa+L40QmU3g2//8g9H6QWWWKX9Ipxj8ltJXP9YbXIMEpz92exvZY4McfGmVpIza3TOtAzanoeUv/vygiGAizscTi6uo1AexMXp1DcKRqyiwhY75SxYFrGN94aunsPTFoeP9d2YQ8STakT8vDTQUyomrjCXOnHqV+B4CgDd9BgAoJsnv9kXMgwh7RpThzw8QbQ64vuLVQ8bXlgBk6BKAV+bVAmCWzCvqkBcGqiKGpRXL38kBmTTr/ZsJsUJSKboJ561evNMDEdK9RhOt+KzkvANaXO/eZVvymGw2Ed5jwBDrk7Rpj6dQDBqr+OjvHlXOvyZJ42f0VxDhDHm+mrO/1kENieMVRJ3XPT7UInj2MAAQienTo3JDvjCp7LwqFIJ5xtTp7YW0Sy/+7K0SgxcyASDgs5TV5gZNySrRlS7TpqZQWXqw742VLgkAjx83fagCIFPQrHzd1zklulCA6lBbhg9SN2qJTe41CK1eF1RH/rv6zfqzHimOZWFNFuSArpgJMwZYBTVQs012MpcyXTX76VsUrggCM2/+p2ckXxfGLiIUNeDBEUlyNFbAUnsEkEqu/W3S/HUF1ZyLgxSWvJZtnaImPtzXLj7Kv+HDtW4IHYG7Xs6QucHSP86lJGBqpcUXwWr7W6Z0UABzitxL/3LUlMnhxFsea6/IwU+U88oDS1edDnKltj5EEswMsDVryMCe6NsFZ4nW+0/98nd/v6k4yIhxb5r1haKeJ+raB4Y7qYVTnPf+gnNCCyE0NSz5kccSRTNohvUDn32TTyCU2hE/Berod++kRNnSkAUs5W+EbIBF6/bnEcd/Wr+hVGNEZYzWoa1g6hx8/ygnEvds6fvzijTWMDla8tp8hoNS+CuoKootne+Y0MnCATTF//OHy9yhBgqQefvt3Swyz0UZ1o5s27n/VHXtCRdEvBrTpn3HbtkdrPv+a5Vu87d97uZY78HdBw6cqJKctDi6TNKN1jZDJg1JJgwz5l7/zlbdnH9AmH3Eo4Odxmgx7+Fly4/5qNGaVBYmWdoOHj0sxej3xwOq639f9xIDgGDGf0xXKw/+fPzAsSqZHESGdJsjbMsYMmlwingLVLP+nY2hgYIqs0z9g4jxA5bSP84NyESV3On25LZd+g/JFIUQVOdHP/m2kLHaEqk2t0/uGg2S1ONIqz67beeZshpvQExFIsQRHR3fqnufDrFWqFj23j6E9YzpU9qpAW/Bjm1nXFUeryzf4YjYYuIyBo3uFiMG6mFtx0erSuq6uCuptz7YCYz6hUD+2nUnS91+GYSAxZmQNnR8VgwjWDJqmup673W3PLug6K0emtEKB6qLf956yu1xewPU0DbanfFtBg3vHkOA6ySw54PVpSEuw0Kt018WyQ5KKr9cVhUMUFGvRCzO5HbZvdOipa0DenzRF0dYbQtwDJA++s6ro8yOaggF3RWlp/MKK7ya6rA70jPSEqKiEyyc8YNvLy/FnMWPfXCgFWG9qsKVd+JkXkVNwBN0OBxpnXt0bZdkE1YJ0ePzv86vs6UY4T6PjE8Cw+roZXl7dx7Or9IYqHGpXfp165AsWL6gZrdgpqlVc/9Sahx3wuJunNnHxkGrqigvPnnkTIU34A3Yop2tO3Xr0jbJbvTJPfzVV3m1KUlrMOrh52M1rADSzpW5PW5N3KHWmIRoe2y0Eflymrfws8M6r+sigwltNXTCdelCLozlxABg3jJXjV9XLFZHXLxdJAC5htGq/9wraHa1zxOToqgizKa/5Fypx+/36Xa7NTEtPU6MEKRU0Q5/tfB0mHAGEMReN2OEVZhu4DpClafzSzyaj0TFJrVum2DRAzZ9f2n79jaENFLz9d+P66YGwtrv0RucVBZNBcoLS2r8mtevRjsS01rHKiLgZEQ7+s2i43pI2wKEJz75uFMzckjAqS5pEqKIygEqlCwK1OxbsepQUHhjtapGQBCdPXFoR/n9zWSaOJ1yFrgomREcLOWlH797DusIo/Qnp8UgVcY+jDMq7AUGEG17uOy5V7l/yZLc+nIDghLGTO0bR8y++EgXX00HBQseFTDy7l7I7+hnkRz9xnc3eLDs9IMh44GHEkQGnyGFabJUjskCE0XkyDDilftXrziq1TnqGHf6zd3RgugUWTE5WSBUACPaRHHkKziw7Idiva41jlkygB1pvUYNTI0SZQkYzIZKshoGjCbmiHs3zFnvFT44j37k8RQ5k5HzutgAZPs6DDTg2bJoe1EA6s+nwDhxyO2Dki1AQjMkjZoPEBlP5tn7ydbez/S1SMX26S8WnDbcRQXZpzzfigrSipsfFOrgL2/pQMXWb3YXB1i4fmncQ0NEl2xRe0LBHBtmqGow0vw1J1dvPubSw0pmTB+JcBTbqXv3nj0SwVjX0JfHBvvPMC96Z74Y0CE0QpOfzlbF/ShaTTEpORbBmRwvxkpzdm7KcRljZuuPGo7tO2xEjygsCrKMWkfOGCeqgvzHNm7YWjX6d33EAHbE/DtnrauQ+4cwMvql3qocJyE73nKjNAcDEEGG7t22aU8VC+snDbjHEzcmcrOVeqg/VmiSd2nu0ePHDhT7zMbS9QurRFrHmtFvQFZqbFyUJVSZZtbZoUBladWReT9LGS3muMukQWnxsTFWIzgwtoKsd/NUnd37444yDUWYeY+R2ub6YV2S46IMY8uM0NrvKj+1edXZALnukd5iJg5QXLFi0b6AsaCow22DUhMSnGp4dCJqW/XqkoKj67eV6vVOmpoybkp7zNRwSTlFTNN1LeApPXP0wEmvjmsRgwaBDAfVGZfcrlOntsnRqpgYI8tlOaWBmqIj+08W5dWEygJsialtsjpnpsWoGGNFEbuNAQ1WF50+uiu3tJrxSHpLQEiJS+3Su8dVMaoiq6AR0rTq/L27jxZW6EzJuraNaopsSvbsLQ9paJOTW2d16ZAWZSFYzMAQEzA4DfrOnT6w50yZp34HdOy8akgrIoK8utb5HGl+n89b7S73+GtqAjyMzICG0Z6oSyHRySlJsXFxUQ47sVqCQer1usvdruJCl8ZDllOkaKKSk+MTEmOd0TZHFNZ1r0+rKS0pKz9X7Oc4MgAit8NxdHpaalJyjM0ajbzU7yovLc/Pc1MCGsQk2o0xRxwjT2l1nU7blpySlBgXF2OPsjsU5Pd6A96ysorywmI/b9BNHexJiYzi8AmHsuZP0wJ+TTNqAXm9Ct36fIc5bJlgrEY5nHZstQaDQV+Nx6tzSo1OZLX14qKEnaiOKKcjyk50vdoXqHH5RVUjD/0aj0gXMCDEEuO0O6K4V/O7qgKi37kcAYNrhxiKxG9tYZtwYjHGqt0ZHeVwqNxfU+OvqfIxRsVM1PPC6vO6XnKz1ygoYNQQ173+P2CNKMXa4lNPAAAAAElFTkSuQmCC';
    // The address of the Deduplication page (the path only, kept in this browser, not in the script) is learnt when its list is on screen, so the
    // installed app can offer it as a shortcut.
    function noteDedupPath() {
        if (!document.querySelector('elm-review-queue-table') || document.querySelector('elm-review-duplicates-sidebar') || document.querySelector('elm-duplicate-field-diff-form')) return;
        try { if (lsGet('elm_dedup_path') !== location.pathname) lsSet('elm_dedup_path', location.pathname); } catch (e) { /* storage unavailable */ }
    }
    let manifestAdded = false;
    function ensureManifest() {
        if (manifestAdded) return;
        manifestAdded = true;
        if (document.querySelector('link[rel="manifest"]')) return;
        const hex = headerRgb ? '#' + headerRgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : '#ef6c00';
        const mark = new Image();
        mark.onload = () => addManifest(hex, mark);
        mark.onerror = () => addManifest(hex, null); // plain orange icon
        mark.src = CSUSB_MARK;
    }
    function addManifest(hex, mark) {
        if (document.querySelector('link[rel="manifest"]')) return;
        // the logo's grey level becomes its opacity, so it can be drawn in white
        let ink = null;
        if (mark) {
            ink = document.createElement('canvas');
            ink.width = mark.naturalWidth; ink.height = mark.naturalHeight;
            const g = ink.getContext('2d');
            g.drawImage(mark, 0, 0);
            const d = g.getImageData(0, 0, ink.width, ink.height);
            for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i]; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; }
            g.putImageData(d, 0, 0);
        }
        const icon = (n) => {
            const c = document.createElement('canvas');
            c.width = c.height = n;
            const g = c.getContext('2d');
            g.fillStyle = hex;
            g.beginPath(); g.roundRect(0, 0, n, n, n * 0.22); g.fill(); // rounded corners, transparent outside them
            if (ink) {
                const w = Math.round(n * 0.68), h = Math.round(w * ink.height / ink.width);
                g.imageSmoothingQuality = 'high';
                g.drawImage(ink, Math.round((n - w) / 2), Math.round((n - h) / 2), w, h);
            }
            return c.toDataURL('image/png');
        };
        const base = location.origin + '/';
        const manifest = { name: 'Element451', short_name: 'Element451', id: base, start_url: base, scope: base, display: 'standalone', background_color: hex, theme_color: hex,
            icons: [192, 512].map(n => ({ src: icon(n), sizes: n + 'x' + n, type: 'image/png', purpose: 'any' })) };
        // the item in the taskbar icon's right-click list (Windows) and the app icon's menu: the Deduplication page, once this browser has seen it
        const dedupPath = (() => { try { return lsGet('elm_dedup_path') || ''; } catch (e) { return ''; } })();
        if (dedupPath.startsWith('/')) manifest.shortcuts = [{ name: 'Deduplication', short_name: 'Dedup', description: 'Open the Deduplication page', url: location.origin + dedupPath, icons: [{ src: icon(96), sizes: '96x96', type: 'image/png' }] }];
        document.addEventListener('securitypolicyviolation', (e) => {
            if (e.violatedDirective.startsWith('manifest-src') || e.violatedDirective.startsWith('default-src')) console.log('[elm2] the page\'s security policy refuses an added web app manifest, so Chrome will not offer to install it');
        }, { once: true });
        const link = document.createElement('link');
        link.rel = 'manifest';
        link.href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
        document.head.appendChild(link);
    }
    // =========================================================
    // CONFIGURATION (same localStorage keys as the classic script, so settings
    // carry over if both scripts are ever installed side by side)
    // =========================================================
    function getBoolSetting(key, defaultValue) {
        const val = lsGet(key);
        if (val === null) return defaultValue;
        return val === 'true';
    }
    function rangeLevel() { // the old slider (0 None ... 4 All): only read to carry an older install's choice over (see loadActions)
        const v = parseInt(lsGet('elm_range_level2'), 10);
        return isNaN(v) ? 4 : Math.max(0, Math.min(4, v));
    }
    // ---- RATING ACTIONS START (pure: no page access, so it can be tested on its own) ----
    // What happens to a pair is chosen by its rating: High, Medium and Low each have one action.
    //   Stop    our picks are applied (per "Use picks from"), then the pair is left for you
    //   Merge   our picks are applied, then it is merged after the countdown
    //   Skip    on to the next pair
    //   Dismiss dismissed after the countdown, with the rating as the reason
    const ACTION_NAMES = ['stop', 'merge', 'skip', 'dismiss'];
    const RATING_LEVELS = ['high', 'medium', 'low'];
    const isAction = (v) => ACTION_NAMES.includes(v);
    // What an older install's settings stood for: the slider (0 None ... 4 All: High, then Medium, then Low in range) and Auto-Skip.
    // A rating in range was left for you (Stop), one out of range was skipped when Auto-Skip was on. Never Merge: "When done" was a per-session choice.
    function actionsFromOld(level, autoSkip) {
        const out = {};
        RATING_LEVELS.forEach((r, i) => { out[r] = (level >= 4 || level >= i + 1) ? 'stop' : (autoSkip ? 'skip' : 'stop'); });
        return out;
    }
    // The action for a pair rated `level`. With no rating yet (Bolt's overview has not shown), the one action all three ratings share, else Stop.
    function actionFor(actions, level) {
        if (level && actions[level]) return actions[level];
        const all = RATING_LEVELS.map(r => actions[r]);
        return all.every(a => a === all[0]) ? all[0] : 'stop';
    }
    // A blocked pair (department, Appeal, Forbidden) is never merged or dismissed by its rating, and is not one for you to work on, so it is skipped,
    // even when its rating is on Stop (Stop means "leave it to me" for the pairs you may work on). Only with every rating on Stop (no automation at all,
    // the script just helps by hand) does a blocked pair stay on screen.
    const blockedAction = (action, actions) => actions && RATING_LEVELS.every(r => actions[r] === 'stop') ? 'stop' : 'skip';
    // Every rating on Skip: a scan (the pairs are only recorded as they go by)
    const isScan = (actions) => RATING_LEVELS.every(r => actions[r] === 'skip');
    // ---- RATING ACTIONS END ----
    const ACTION_KEY = (r) => 'elm_action_' + r;
    function loadActions() {
        const a = {};
        let have = false;
        RATING_LEVELS.forEach(r => { const v = lsGet(ACTION_KEY(r)); if (isAction(v)) { a[r] = v; have = true; } });
        if (!have) Object.assign(a, actionsFromOld(rangeLevel(), getBoolSetting('elm_auto_skip_blocked', true)));
        RATING_LEVELS.forEach(r => { if (!isAction(a[r])) a[r] = 'stop'; });
        return a;
    }
    const CFG = Object.defineProperties({}, {
        // Action per rating: { high, medium, low } each one of stop / merge / skip / dismiss (see RATING ACTIONS above).
        ACTIONS:                  { get() { return loadActions(); } },
        // Whose picks are used on pairs set to Stop or Merge: 'ours' (our rules, incl. the applicant rule) or
        // 'bolt' (leave Bolt's picks; ours only fills rows Bolt left unselected).
        USE_PICKS:                { get() { return lsGet('elm_use_picks') === 'bolt' ? 'bolt' : 'ours'; } },
        // Seconds of the auto-merge cancel window (never below 2: the window is required).
        // The countdown drop-down also offers "race lights": a 4 second countdown drawn as a start signal.
        COUNTDOWN_STYLE:          { get() { return lsGet('elm_merge_countdown') === 'race' ? 'race' : 'ring'; } },
        MERGE_COUNTDOWN:          { get() { const raw = lsGet('elm_merge_countdown'); if (raw === 'race') return 4; const v = parseInt(raw, 10); return isNaN(v) ? 4 : Math.max(2, Math.min(15, v)); } },
        HIGHLIGHT_ROWS:           { get() { return getBoolSetting('elm_highlight_rows', true); } },
        SHOW_MERGE_COUNTER:       { get() { return getBoolSetting('elm_show_merge_counter', false); } },
        NEXT_AFTER_MERGE:         { get() { return getBoolSetting('elm_next_after_merge', true); } },
        ALLOWED_DEPARTMENT:       { get() { return lsGet('elm_allowed_department') || 'UnderGrad'; } },
        ALLOW_APPEAL:             { get() { return getBoolSetting('elm_allow_appeal', false); } },
        ALLOW_FORBIDDEN:          { get() { return getBoolSetting('elm_allow_forbidden', false); } },
        // A pair with different Coyote IDs (School Ids) or clearly different birth dates is dismissed, whatever its rating.
        DISMISS_ID_MISMATCH:      { get() { return getBoolSetting('elm_dismiss_id_mismatch', true); } },
        // A system notification when a run of automatic merges, skips and dismissals stops.
        NOTIFY_STOP:              { get() { return getBoolSetting('elm_notify_stop', true); } },
    });
    // =========================================================
    // CSS
    // =========================================================
    const css = `
        /* --- Material 3 design tokens for OUR UI (gear, counter, settings pane, comparison
               bar). Primary is Element451's orange header colour (sampled; #ef6c00 until found). --- */
        :root {
            --md-primary: var(--elm2-header-color, #ef6c00);
            --md-primary-text: color-mix(in srgb, var(--md-primary) 76%, #000);
            --md-primary-container: color-mix(in srgb, var(--md-primary) 18%, #fff);
            --md-on-primary-container: color-mix(in srgb, var(--md-primary) 30%, #000);
            --md-primary-track: color-mix(in srgb, var(--md-primary) 26%, #fff);
            --md-on-surface: #1a1c20;
            --md-on-surface-variant: #434750;
            --md-outline: #73777f;
            --md-surface-container-low: #f7f4f1;
            --md-surface-container: #f1ede8;
            --md-surface-container-high: #ece7e2;
            --md-search-fill: #f5f5f5;
            --md-surface-container-highest: #e6e1db;
            --md-error: #b3261e;
            --md-elev-1: 0 1px 2px rgba(0,0,0,.3), 0 1px 3px 1px rgba(0,0,0,.15);
            --md-elev-3: 0 1px 3px rgba(0,0,0,.3), 0 4px 8px 3px rgba(0,0,0,.15);
            --md-ease: cubic-bezier(.2, 0, 0, 1);
        }
        /* --- LOCKDOWN: red "Merge Contacts" button + null symbol --- */
        body.elm2-blocked .review-queue-nav-visible ~ * .bolt-stackable-sidebar-header-actions button:last-of-type,
        body.elm2-blocked bolt-stackable-sidebar-header-actions button:last-of-type {
            background-color: #d32f2f !important;
            border-color: #d32f2f !important;
        }
        body.elm2-blocked bolt-stackable-sidebar-header-actions button:last-of-type .button-content-wrapper {
            font-size: 0 !important;
        }
        body.elm2-blocked bolt-stackable-sidebar-header-actions button:last-of-type .button-content-wrapper::after {
            content: "\\2205";
            font-size: 16px;
            font-weight: bold;
        }
        /* --- Row highlighting for the specific diff-row that triggered a lockdown --- */
        .diff-row.elm2-blocked-row {
            background-color: #ffcdd2 !important;
            border-radius: 4px;
            box-shadow: inset 0 0 0 2px #b71c1c;
        }
        .diff-row.elm2-blocked-row .diff-title,
        .diff-row.elm2-blocked-row .diff-value-button {
            color: #b71c1c !important;
        }
        /* --- Contact card highlight for forbidden-name detection --- */
        .contact-card.elm2-blocked-card {
            outline: 3px solid #b71c1c;
            outline-offset: -3px;
        }
        /* --- Applicant-side driven resolution: light yellow tint (replaces the old
               pixel-overlay approach — much simpler now that each side is its own
               button element instead of a shared row) --- */
        /* --- AI-vs-script pick comparison bar + per-row disagreement badges --- */
        /* Shared toast stack (also used by database-v2.js): bottom-left, stacks upward. */
        #elm2-toast-stack { position: fixed; left: 16px; bottom: 16px; z-index: 10002; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
        .elm2-toast { display: flex; align-items: center; gap: 12px; box-sizing: border-box; min-height: 48px; max-width: 340px; padding: 8px 16px 8px 12px; border-radius: 4px; background: #2f3236; color: #f1f3f7; font: 400 14px/20px 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif; letter-spacing: .25px; box-shadow: var(--md-elev-3); opacity: 0; transform: translateY(8px); transition: opacity .25s var(--md-ease), transform .25s var(--md-ease); }
        .elm2-toast.visible { opacity: 1; transform: none; }
        .elm2-toast.elm2-notice, .elm2-toast.elm2-result { padding-left: 16px; }
        .elm2-toast.elm2-stop { pointer-events: auto; align-items: flex-start; border-left: 4px solid var(--md-primary, #ef6c00); padding: 10px 8px 10px 14px; }
        .elm2-stop-text { flex: 1; min-width: 0; }
        .elm2-stop-text strong { font-weight: 600; }
        .elm2-stop-close { flex: none; width: 28px; height: 28px; margin: -2px 0 0 0; border: 0; border-radius: 50%; background: transparent; color: inherit; font: 400 20px/28px Arial, sans-serif; cursor: pointer; }
        .elm2-stop-close:hover { background: rgba(255,255,255,.14); }
        /* Material 3 dialog: 32% scrim, tonal container, hero indicator, headline + supporting text,
           filled error button. Container radius = button radius (24) + gap (16) so the corners nest. */
        #elm2-merge-overlay {
            position: fixed; inset: 0; z-index: 10001; display: flex; align-items: center; justify-content: center;
            background: rgba(0, 0, 0, .32); opacity: 0; pointer-events: none; transition: opacity .2s var(--md-ease);
        }
        #elm2-merge-overlay.visible { opacity: 1; pointer-events: auto; }
        /* the overlay is sized to the merge panel by placeMergeOverlay(); without a panel it covers the page */
        #elm2-merge-overlay .elm2-merge-card {
            box-sizing: border-box; width: 360px; max-width: calc(100% - 32px); padding: 40px 16px 16px; border-radius: 40px;
            background: #efebe6; color: #1a1c20; box-shadow: var(--md-elev-3); text-align: center;
            font-family: 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif;
            transform: scale(.85); opacity: 0; transition: transform .25s cubic-bezier(.05, .7, .1, 1), opacity .15s linear;
        }
        #elm2-merge-overlay.visible .elm2-merge-card { transform: scale(1); opacity: 1; }
        #elm2-merge-overlay .elm2-ring { position: relative; width: 160px; height: 160px; margin: 0 auto 24px; }
        #elm2-merge-overlay .elm2-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
        #elm2-merge-overlay .elm2-ring-track { fill: none; stroke: #f9dedc; stroke-width: 6; stroke-linecap: round; transition: stroke-dasharray .6s cubic-bezier(.2, 0, 0, 1), stroke-dashoffset .6s cubic-bezier(.2, 0, 0, 1), opacity .3s linear; }
        #elm2-merge-overlay .elm2-ring-arc { fill: none; stroke: #b3261e; stroke-width: 6; stroke-linecap: round; stroke-dashoffset: 0; transition: stroke-dasharray .6s cubic-bezier(.2, 0, 0, 1), stroke-dashoffset .6s cubic-bezier(.2, 0, 0, 1), stroke .3s linear; }
        #elm2-merge-overlay #elm2-merge-count { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 57px; line-height: 64px; font-weight: 400; color: #b3261e; }
        #elm2-merge-overlay #elm2-merge-title { margin: 0 8px 8px; font-size: 24px; line-height: 32px; font-weight: 400; color: #1a1c20; }
        #elm2-merge-overlay #elm2-merge-summary { margin: 0 12px 32px; font-size: 15px; line-height: 22px; letter-spacing: .15px; color: #434750; }
        #elm2-merge-overlay #elm2-merge-summary .brief-line { margin: 0 0 6px; }
        #elm2-merge-overlay #elm2-merge-summary .brief-names { font-size: 17px; line-height: 24px; font-weight: 600; color: #1a1c20; margin-bottom: 10px; }
        #elm2-merge-overlay #elm2-merge-summary b { font-weight: 700; color: #1a1c20; }
        #elm2-merge-overlay #elm2-merge-summary .brief-score-high { color: #2e7d32; }
        #elm2-merge-overlay #elm2-merge-summary .brief-score-medium { color: #ef6c00; }
        #elm2-merge-overlay #elm2-merge-summary .brief-score-low { color: #d32f2f; }
        /* Our write-up in Bolt's analysis card: ours shows by default, Bolt's own header and text come back with the button. */
        bolt-card.analysis-card.elm2-an-ours .analysis-header, bolt-card.analysis-card.elm2-an-ours .analysis-summary { display: none !important; }
        bolt-card.analysis-card.elm2-an-bolt .elm2-an-text, bolt-card.analysis-card.elm2-an-bolt .elm2-an-table { display: none; }
        .elm2-an[data-view="ours"] .elm2-an-table, .elm2-an[data-view="points"] .elm2-an-text { display: none; }
        /* while the pair is being read and scored: a cover over the fields (it hides the matching rows being shown and hidden again and
           blocks clicks), the Material 3 Expressive loading indicator, and pulsing placeholder lines where the analysis will be */
        #elm2-busy { position: absolute; inset: 0; z-index: 40; background: #fff; display: flex; justify-content: center; align-items: flex-start; padding-top: 96px; cursor: progress; }
        /* the Material 3 Expressive loading indicator, contained: a shape that morphs through a sequence of shapes while it turns, in a round container */
        #elm2-busy .elm2-li { width: 56px; height: 56px; border-radius: 50%; background: var(--md-primary-container, #fde3cc); display: flex; align-items: center; justify-content: center; }
        #elm2-busy .elm2-li svg { width: 44px; height: 44px; }
        #elm2-busy .elm2-li path { fill: var(--md-primary-text, #b34e00); }
        body.elm2-reading bolt-slide-toggle.hide-matching-items-toggle { visibility: hidden !important; }
        bolt-card.analysis-card.elm2-an-wait .analysis-header, bolt-card.analysis-card.elm2-an-wait .analysis-summary { display: none !important; }
        .elm2-an-skel { display: flex; flex-direction: column; gap: 10px; padding: 6px 0 4px; }
        .elm2-an-skel-bar { display: flex; align-items: center; gap: 8px; }
        .elm2-an-skel span { display: block; height: 12px; border-radius: 6px; background: var(--md-surface-container-high, #ece7e2); animation: elm2-pulse 1.3s ease-in-out infinite; }
        .elm2-an-skel-bar span:nth-child(1) { width: 110px; height: 22px; border-radius: 11px; } .elm2-an-skel-bar span:nth-child(2) { width: 60px; height: 22px; border-radius: 11px; animation-delay: .15s; }
        .elm2-an-skel > span:nth-child(2) { width: 92%; animation-delay: .1s; } .elm2-an-skel > span:nth-child(3) { width: 78%; animation-delay: .25s; } .elm2-an-skel > span:nth-child(4) { width: 55%; animation-delay: .4s; }
        @keyframes elm2-pulse { 0%, 100% { opacity: .4; } 50% { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) { .elm2-an-skel span { animation-duration: 3s; } }
        .elm2-an { margin: 0 0 8px; }
        .elm2-an-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 0 0 6px; }
        .elm2-an-title { font-size: 14px; line-height: 20px; font-weight: 500; letter-spacing: .1px; color: #1a1c20; }
        .elm2-an-chip { display: inline-block; padding: 1px 10px; border-radius: 12px; font-size: 12px; line-height: 20px; font-weight: 600; color: #fff; cursor: help; }
        .elm2-an-high { background: #2e7d32; } .elm2-an-medium { background: #ef6c00; } .elm2-an-low { background: #d32f2f; } .elm2-an-pending { background: var(--elm2-bolt-blue, #1976d2); }
        .elm2-an-pts { font-size: 12px; color: #5f6368; }
        /* chips beside our score: department and blockers (the same colours as the Database script's list badges), Bolt's own score */
        .elm2-an-flag { display: inline-block; padding: 1px 10px; border-radius: 12px; font-size: 12px; line-height: 20px; font-weight: 600; cursor: help; background: #eceef4; color: #434750; }
        .elm2-an-flag[data-dept="UnderGrad"] { background: #f3e5f5; color: #6a1b9a; } .elm2-an-flag[data-dept="Grad/IA"] { background: #e3f2fd; color: #1565c0; }
        .elm2-an-flag[data-flag="appeal"] { background: #fff8e1; color: #f57f17; } .elm2-an-flag[data-flag="forbidden"], .elm2-an-flag[data-flag="test"] { background: #fce4ec; color: #c2185b; }
        .elm2-an-flag[data-flag="twins"] { background: #ede7f6; color: #5e35b1; }
        .elm2-an-flag[data-blocked="1"] { box-shadow: inset 0 0 0 1.5px currentColor; }
        .elm2-an-flag[data-flag="bolt"] { background: transparent; box-shadow: inset 0 0 0 1px rgba(26, 28, 32, .24); color: #434750; font-weight: 500; }
        .elm2-an-views { margin-left: auto; display: inline-flex; border: 1px solid rgba(26, 28, 32, .24); border-radius: 12px; overflow: hidden; }
        .elm2-an-toggle { padding: 2px 10px; border: 0; border-left: 1px solid rgba(26, 28, 32, .24); background: transparent; color: #434750; font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; }
        .elm2-an-toggle:first-child { border-left: 0; }
        .elm2-an-toggle:hover { background: color-mix(in srgb, var(--md-primary) 10%, transparent); }
        .elm2-an-toggle[aria-pressed="true"] { background: var(--md-primary-container); color: var(--md-on-primary-container); font-weight: 600; }
        /* the points view: one row per rule that applied, the total and why that total is the rating it is */
        .elm2-an-table { width: 100%; border-collapse: collapse; font-size: 12.5px; line-height: 17px; color: #434750; margin: 0 0 6px; }
        .elm2-an-table th { text-align: left; font-weight: 600; color: #1a1c20; padding: 3px 6px; border-bottom: 1px solid rgba(26, 28, 32, .24); }
        .elm2-an-table td { padding: 3px 6px; border-bottom: 1px solid rgba(26, 28, 32, .08); vertical-align: top; }
        .elm2-an-table .elm2-an-num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; font-weight: 600; }
        .elm2-an-table .elm2-an-plus { color: #2e7d32; } .elm2-an-table .elm2-an-minus { color: #d32f2f; }
        .elm2-an-strong { display: inline-block; margin-left: 2px; padding: 0 6px; border-radius: 8px; background: #e8f5e9; color: #2e7d32; font-size: 11px; line-height: 16px; font-weight: 600; white-space: nowrap; }
        .elm2-an-table tfoot td { border-bottom: 0; font-weight: 600; color: #1a1c20; }
        .elm2-an-table tfoot .elm2-an-why td { font-weight: 400; color: #434750; }
        /* Score chips (list and sidebar): the whole chip shows only our label (data-elm2-label), whatever Bolt put inside it (its own
           High / Medium / Low text, an info icon); drawing it from the chip's own ::after also keeps a re-render of Bolt's text from flickering it. */
        elm-deduplication-score-chip bolt-chip[data-elm2-label] { font-size: 0 !important; }
        elm-deduplication-score-chip bolt-chip[data-elm2-label] > * { display: none !important; }
        elm-deduplication-score-chip bolt-chip[data-elm2-label]::after { content: attr(data-elm2-label); font-size: 12px; line-height: 20px; font-weight: 500; color: #fff; }
        .elm2-an-text p { margin: 0 0 6px; font-size: 13px; line-height: 19px; color: #434750; }
        .elm2-an-text .elm2-an-verdict { font-size: 14px; font-weight: 600; color: #1a1c20; }
        #elm2-merge-overlay #elm2-merge-cancel { position: relative; width: 100%; height: 48px; border: none; border-radius: 24px; background: #b3261e; color: #fff; font-family: inherit; font-weight: 500; font-size: 14px; line-height: 20px; letter-spacing: .1px; cursor: pointer; overflow: hidden; transition: box-shadow .2s var(--md-ease); }
        #elm2-merge-overlay #elm2-merge-cancel::after { content: ''; position: absolute; inset: 0; background: #fff; opacity: 0; transition: opacity .2s var(--md-ease); }
        #elm2-merge-overlay #elm2-merge-cancel:hover { box-shadow: var(--md-elev-1); }
        #elm2-merge-overlay #elm2-merge-cancel:hover::after { opacity: .08; }
        #elm2-merge-overlay #elm2-merge-cancel:active::after { opacity: .12; }
        /* Element451's own "Skip merge completion screen" / "Skip this screen next time" switches would remove the
           card Next after merge reads, so they are hidden while that setting is on (and only while they are off). */
        body.elm2-next-after-merge bolt-slide-toggle.skip-merge-completion-toggle:has(button[aria-checked="false"]),
        body.elm2-next-after-merge bolt-slide-toggle.merge-completion-skip-toggle:has(button[aria-checked="false"]) { display: none !important; }
        /* At 0 a green ring is drawn from 12 o'clock counter-clockwise (the circle is mirrored, so its
           path runs the other way) while the red arc fades out. */
        #elm2-merge-overlay .elm2-ring-fill { fill: none; stroke: #2e7d32; stroke-width: 6; stroke-linecap: round; opacity: 0; transition: stroke-dasharray .7s cubic-bezier(.2, 0, 0, 1), opacity .15s linear; }
        #elm2-merge-overlay .elm2-merge-card.done .elm2-ring-fill { opacity: 1; }
        #elm2-merge-overlay .elm2-merge-card.done .elm2-ring-arc { opacity: 0; transition: opacity .3s linear; }
        /* "Race lights" countdown style: three lamps instead of the ring. Red lamps light one per second (3, 2, 1),
           then all three go green with "GO!". */
        #elm2-kart-lane { position: fixed; top: 0; bottom: 0; overflow: hidden; z-index: 9990; pointer-events: none; }
        #elm2-kart-lane .elm2-kart { position: absolute; will-change: transform; }
        #elm2-kart-lane .elm2-kart svg { display: block; overflow: visible; animation: elm2-kart-bob .5s steps(1) infinite; }
        #elm2-kart-lane .elm2-kart.flip svg { transform: scaleX(-1); }
        #elm2-kart-lane .elm2-kart.c1 { --c: #29b6f6; --c2: #e1f5fe; } /* the three drift-spark colours: blue, orange and yellow, pink */
        #elm2-kart-lane .elm2-kart.c2 { --c: #f09033; --c2: #fff332; }
        #elm2-kart-lane .elm2-kart.c3 { --c: #ff4fa3; --c2: #ffd9ec; }
        #elm2-kart-lane .elm2-kart .hubA { animation: elm2-kart-a .24s steps(1) infinite; }
        #elm2-kart-lane .elm2-kart .hubB { animation: elm2-kart-b .24s steps(1) infinite; }
        /* the wheel sparks are a wave that swells, curls over to the left and crashes into spray (twelve frames, one at a time), with
           tongues of fire licking out of its left edge while it builds */
        #elm2-kart-lane .elm2-kart .wv { animation: elm2-kart-frame12 .48s steps(1) infinite; }
        #elm2-kart-lane .elm2-kart .tip { opacity: .6; }
        #elm2-kart-lane .elm2-kart .sparks, #elm2-kart-lane .elm2-kart .lines { opacity: 0; }
        /* speed lines: each line is 11 frames across the whole drawing (it grows out of the right edge, slides left, then shrinks
           into the left edge); one frame shows at a time, and the lines start at different moments */
        #elm2-kart-lane .elm2-kart .sk { animation: elm2-kart-sk .44s steps(1) infinite; }
        #elm2-kart-lane .elm2-kart .so { fill: var(--c, #f09033); }
        #elm2-kart-lane .elm2-kart .sy { fill: var(--c2, #fff332); }
        #elm2-kart-lane .elm2-kart .lines path { fill: var(--c, #fff); }
        #elm2-kart-lane .elm2-kart.c1 .sparks, #elm2-kart-lane .elm2-kart.c2 .sparks, #elm2-kart-lane .elm2-kart.c3 .sparks { opacity: 1; }
        #elm2-kart-lane .elm2-kart.c1 .pl.x { display: none; } /* the first colour throws fewer sparks */
        #elm2-kart-lane .elm2-kart .tr { display: none; } /* the wheel trails grow with each stage (the drive-off keeps the last size) */
        #elm2-kart-lane .elm2-kart.c1 .t1, #elm2-kart-lane .elm2-kart.c2 .t2, #elm2-kart-lane .elm2-kart.c3 .t3 { display: inline; }
        /* Each spark is a small plus that flares and drifts back and down, then goes out; the five are out of step. */
        #elm2-kart-lane .elm2-kart .pl { animation: elm2-kart-spark .48s steps(1) infinite; animation-delay: var(--d, 0s); }
        #elm2-kart-lane .elm2-kart .pl .pa { animation: elm2-kart-arm .48s steps(1) infinite; animation-delay: var(--d, 0s); }
        #elm2-kart-lane .elm2-kart .p1 { --d: -.12s; } #elm2-kart-lane .elm2-kart .p2 { --d: -.24s; }
        #elm2-kart-lane .elm2-kart .p3 { --d: -.36s; } #elm2-kart-lane .elm2-kart .p4 { --d: -.06s; }
        #elm2-kart-lane .elm2-kart.go svg { animation: none; }
        #elm2-kart-lane .elm2-kart.go .lines { opacity: 1; }
        /* driving off: no sparks; the borders of the tyres turn pink instead, pink arcs running round each tyre (the white glints on the wheels keep turning) */
        #elm2-kart-lane .elm2-kart.go .sparks { display: none; }
        #elm2-kart-lane .elm2-kart .rims { opacity: 0; }
        #elm2-kart-lane .elm2-kart .rims path { fill: var(--c, #ff4fa3); }
        #elm2-kart-lane .elm2-kart.go .rims { opacity: 1; }
        #elm2-kart-lane .elm2-kart .rim { animation: elm2-kart-rim .4s steps(1) infinite; }
        @keyframes elm2-kart-bob { 0% { margin-top: 0; } 50% { margin-top: -4px; } }
        @keyframes elm2-kart-a { 0% { opacity: 1; } 50% { opacity: 0; } }
        @keyframes elm2-kart-b { 0% { opacity: 0; } 50% { opacity: 1; } }
        @keyframes elm2-kart-spark { 0% { opacity: 1; transform: translate(0, 0); } 25% { transform: translate(-1px, 0); } 50% { transform: translate(-2px, 1px); } 75% { opacity: 0; } }
        @keyframes elm2-kart-sk { 0% { opacity: 1; } 9.091% { opacity: 0; } } /* visible for 1 of the 11 frames */
        @keyframes elm2-kart-rim { 0% { opacity: 1; } 10% { opacity: 0; } } /* visible for 1 of the 10 steps */
        @keyframes elm2-kart-frame12 { 0% { opacity: 1; } 8.333% { opacity: 0; } } /* visible for 1 of the 12 frames */
        @keyframes elm2-kart-arm { 0% { opacity: 0; } 25% { opacity: 1; } 50% { opacity: 0; } }
        #elm2-merge-overlay .elm2-lamps { display: none; }
        #elm2-merge-overlay .elm2-merge-card.race .elm2-ring svg, #elm2-merge-overlay .elm2-merge-card.race #elm2-merge-count { display: none; }
        #elm2-merge-overlay .elm2-merge-card.race .elm2-lamps { position: absolute; left: 0; right: 0; top: 50%; height: 68px; margin-top: -34px; box-sizing: border-box; padding: 0 12px; border-radius: 34px; background: #1f2124; box-shadow: inset 0 2px 6px rgba(0,0,0,.5); display: flex; align-items: center; justify-content: space-between; }
        #elm2-merge-overlay .elm2-lamps i { width: 40px; height: 40px; border-radius: 50%; background: #3a3d42; box-shadow: inset 0 2px 4px rgba(0,0,0,.6); transition: background-color .08s linear, box-shadow .08s linear; }
        #elm2-merge-overlay .elm2-lamps i.red { background: #ff3b30; box-shadow: 0 0 14px 3px rgba(255, 59, 48, .65), inset 0 -3px 6px rgba(0,0,0,.25); }
        #elm2-merge-overlay .elm2-lamps i.green { background: #34d058; box-shadow: 0 0 14px 3px rgba(52, 208, 88, .7), inset 0 -3px 6px rgba(0,0,0,.2); }
        #elm2-merge-overlay .elm2-merge-card.done .elm2-ring-track { opacity: 0 !important; }
        #elm2-merge-overlay .elm2-merge-card.fired #elm2-merge-cancel { opacity: .38; pointer-events: none; }
        #elm2-merge-overlay .elm2-merge-card.done #elm2-merge-count { color: #2e7d32; }
        @keyframes elm2-count-in { from { opacity: 0; transform: scale(.7); } to { opacity: 1; transform: scale(1); } }
        #elm2-merge-overlay #elm2-merge-cancel:focus-visible { outline: 3px solid rgba(179, 38, 30, .4); outline-offset: 2px; }
        /* --- Review Queue / History tabs: Material 3 primary tabs ---
           48px, label-medium text, indicator = 3px rounded-top bar as wide as the label,
           1px divider under the whole bar, hover/press state layers. --- */
        .mat-mdc-tab-link-container:not(#elm2x) { background: transparent !important; border-bottom: 1px solid color-mix(in srgb, var(--md-outline) 35%, transparent) !important; }
        .mat-mdc-tab-link-container:not(#elm2x) .mat-mdc-tab-links { border: none !important; justify-content: flex-start !important; }
        .mat-mdc-tab-link-container:not(#elm2x) .mdc-tab.mat-mdc-tab-link { flex: 0 0 auto !important; height: 48px !important; min-width: 90px !important; padding: 0 24px !important; opacity: 1 !important; background: transparent !important; transition: background-color .2s var(--md-ease); }
        .mat-mdc-tab-link-container:not(#elm2x) .mdc-tab.mat-mdc-tab-link .mdc-tab__text-label { color: var(--md-on-surface-variant) !important; font-family: 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif !important; font-size: 14px !important; line-height: 20px !important; font-weight: 500 !important; letter-spacing: .1px !important; text-transform: none !important; }
        .mat-mdc-tab-link-container:not(#elm2x) .mdc-tab.mat-mdc-tab-link:hover { background: color-mix(in srgb, var(--md-on-surface) 8%, transparent) !important; }
        .mat-mdc-tab-link-container:not(#elm2x) .mdc-tab.mat-mdc-tab-link:active { background: color-mix(in srgb, var(--md-on-surface) 12%, transparent) !important; }
        .mat-mdc-tab-link-container:not(#elm2x) .mdc-tab.mat-mdc-tab-link:focus-visible { outline: 2px solid var(--md-primary) !important; outline-offset: -2px; }
        .mat-mdc-tab-link-container:not(#elm2x) .mdc-tab--active.mat-mdc-tab-link .mdc-tab__text-label { color: var(--md-primary-text) !important; }
        .mat-mdc-tab-link-container:not(#elm2x) .mdc-tab--active.mat-mdc-tab-link:hover { background: color-mix(in srgb, var(--md-primary) 8%, transparent) !important; }
        .mat-mdc-tab-link-container:not(#elm2x) .mdc-tab.mat-mdc-tab-link .mdc-tab__ripple,
        .mat-mdc-tab-link-container:not(#elm2x) .mdc-tab.mat-mdc-tab-link .mat-mdc-tab-ripple { display: none !important; }
        .mat-mdc-tab-link-container:not(#elm2x) .mdc-tab.mat-mdc-tab-link .mdc-tab-indicator { left: 24px !important; right: 24px !important; width: auto !important; }
        .mat-mdc-tab-link-container:not(#elm2x) .mdc-tab.mat-mdc-tab-link .mdc-tab-indicator__content--underline { border-top-width: 3px !important; border-radius: 3px 3px 0 0 !important; border-color: var(--md-primary) !important; }
        /* --- Advanced Filters sidebar (list page): compact, Material 3 --- */
        /* Panel width: Element sizes the overlay pane at 60% of the screen. The container inside it is
           sized separately, so both are set to the same width (setting only the pane clipped the content). */
        .cdk-overlay-pane:has(elm-review-queue-filters-sidebar),
        bolt-stackable-sidebar-container:has(elm-review-queue-filters-sidebar),
        elm-review-queue-filters-sidebar,
        elm-review-queue-filters-sidebar bolt-stackable-sidebar { width: min(640px, 100vw) !important; max-width: 100vw !important; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-content { background: #ebe5de !important; color: var(--md-on-surface); font-family: 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-header-wrapper { display: flex !important; flex-wrap: nowrap !important; padding: 12px 16px 12px 8px !important; min-height: 0 !important; gap: 8px !important; align-items: center !important; border-bottom: 1px solid color-mix(in srgb, var(--md-outline) 25%, transparent) !important; background: transparent !important; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-header-wrapper bolt-stackable-sidebar-header { flex: 1 1 auto !important; min-width: 0 !important; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-close-button { width: 40px !important; height: 40px !important; padding: 0 !important; border: none !important; border-radius: 50% !important; flex: 0 0 auto !important; color: var(--md-on-surface-variant) !important; background: transparent !important; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-header-title { margin: 0 !important; font-size: 22px !important; line-height: 28px !important; font-weight: 400 !important; color: var(--md-on-surface) !important; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-header-actions { display: flex !important; gap: 8px !important; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-header-actions button { height: 40px !important; min-width: 0 !important; padding: 0 20px !important; border: none !important; border-radius: 20px !important; box-shadow: none !important; font-size: 14px !important; line-height: 20px !important; font-weight: 500 !important; letter-spacing: .1px !important; text-transform: none !important; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-header-actions button.bolt-button-color-accent { background: transparent !important; color: var(--md-primary-text) !important; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-header-actions button.bolt-button-color-accent:hover { background: color-mix(in srgb, var(--md-primary) 10%, transparent) !important; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-header-actions button.bolt-button-color-accent-dark { background: var(--md-primary) !important; color: #fff !important; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-header-actions button.bolt-button-color-accent-dark:hover { box-shadow: var(--md-elev-1) !important; }
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-header-actions button.bolt-button-disabled { background: rgba(26, 28, 32, .12) !important; color: rgba(26, 28, 32, .38) !important; box-shadow: none !important; }
        elm-review-queue-filters-sidebar .bolt-copilot-button { display: none !important; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-body { display: block !important; padding: 12px 16px 16px !important; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-section { display: block; margin: 0 0 8px !important; padding: 12px 16px 14px !important; border: 1px solid rgba(26, 28, 32, .08) !important; border-radius: 16px !important; box-shadow: 0 1px 2px rgba(0, 0, 0, .08) !important; background: #fffcfa !important; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-section .title { margin: 0 0 10px !important; padding: 0 !important; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-section .title-content h3 { margin: 0 !important; font-size: 14px !important; line-height: 20px !important; font-weight: 500 !important; letter-spacing: .1px; color: var(--md-on-surface) !important; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-section .description { margin: 2px 0 0 !important; font-size: 12px !important; line-height: 16px !important; letter-spacing: .4px; color: var(--md-on-surface-variant) !important; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-section .separator { display: none !important; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-section .content { padding: 0 !important; margin: 0 !important; }
        elm-review-queue-filters-sidebar bolt-fields { display: flex !important; flex-direction: column !important; gap: 12px !important; }
        elm-review-queue-filters-sidebar bolt-field { display: flex !important; flex-direction: column !important; align-items: stretch !important; gap: 6px !important; margin: 0 !important; padding: 0 !important; }
        elm-review-queue-filters-sidebar bolt-field-label { width: auto !important; margin: 0 !important; padding: 0 !important; font-size: 12px !important; line-height: 16px !important; font-weight: 500 !important; letter-spacing: .4px; color: var(--md-on-surface-variant) !important; }
        elm-review-queue-filters-sidebar .bolt-chip-list-wrapper { display: flex !important; flex-wrap: wrap !important; gap: 8px !important; }
        elm-review-queue-filters-sidebar bolt-chip-check.bolt-chip:not(#elm2x) { display: inline-flex !important; align-items: center !important; box-sizing: border-box !important; height: 32px !important; min-height: 0 !important; margin: 0 !important; padding: 0 12px !important; border-radius: 8px !important; border: 1px solid var(--md-outline) !important; background: transparent !important; color: var(--md-on-surface-variant) !important; box-shadow: none !important; font-size: 14px !important; line-height: 20px !important; font-weight: 500 !important; letter-spacing: .1px; cursor: pointer; transition: background-color .2s var(--md-ease); }
        elm-review-queue-filters-sidebar bolt-chip-check.bolt-chip:not(#elm2x):hover { background: color-mix(in srgb, var(--md-on-surface) 8%, transparent) !important; }
        elm-review-queue-filters-sidebar bolt-chip-check:not(#elm2x) .bolt-chip-text { display: flex !important; align-items: center !important; gap: 6px !important; padding: 0 !important; color: inherit !important; }
        elm-review-queue-filters-sidebar bolt-chip-check .mat-ripple { display: none !important; }
        elm-review-queue-filters-sidebar bolt-chip-check:not(#elm2x) bolt-icon { display: none !important; }
        elm-review-queue-filters-sidebar bolt-chip-check.mat-mdc-chip-selected:not(#elm2x),
        elm-review-queue-filters-sidebar bolt-chip-check.mdc-evolution-chip--selected:not(#elm2x),
        elm-review-queue-filters-sidebar bolt-chip-check[aria-selected="true"]:not(#elm2x),
        elm-review-queue-filters-sidebar bolt-chip-check[aria-checked="true"]:not(#elm2x) { border-color: transparent !important; background: var(--md-primary-container) !important; color: var(--md-on-primary-container) !important; }
        elm-review-queue-filters-sidebar bolt-chip-check.mat-mdc-chip-selected:not(#elm2x) .bolt-chip-text,
        elm-review-queue-filters-sidebar bolt-chip-check.mdc-evolution-chip--selected:not(#elm2x) .bolt-chip-text,
        elm-review-queue-filters-sidebar bolt-chip-check[aria-selected="true"]:not(#elm2x) .bolt-chip-text,
        elm-review-queue-filters-sidebar bolt-chip-check[aria-checked="true"]:not(#elm2x) .bolt-chip-text { color: var(--md-on-primary-container) !important; }
        elm-review-queue-filters-sidebar bolt-chip-check.mat-mdc-chip-selected:not(#elm2x) bolt-icon,
        elm-review-queue-filters-sidebar bolt-chip-check.mdc-evolution-chip--selected:not(#elm2x) bolt-icon,
        elm-review-queue-filters-sidebar bolt-chip-check[aria-selected="true"]:not(#elm2x) bolt-icon,
        elm-review-queue-filters-sidebar bolt-chip-check[aria-checked="true"]:not(#elm2x) bolt-icon { display: inline-flex !important; width: 16px !important; height: 16px !important; color: var(--md-on-primary-container) !important; }
        elm-review-queue-filters-sidebar .bolt-field-range-controls { display: grid !important; grid-template-columns: 1fr 1fr; gap: 8px !important; }
        elm-review-queue-filters-sidebar .bolt-field-range-controls .bolt-form-field-label-wrapper { display: block; margin: 0 0 2px !important; }
        elm-review-queue-filters-sidebar .bolt-field-range-controls bolt-label { font-size: 12px !important; line-height: 16px !important; letter-spacing: .4px; color: var(--md-on-surface-variant) !important; }
        elm-review-queue-filters-sidebar input[boltinput][type="date"]:not(#elm2x) { box-sizing: border-box; width: 168px; max-width: 100%; height: 40px; padding: 0 10px; border: 1px solid var(--md-outline); border-radius: 8px; background: transparent; color: var(--md-on-surface); font-family: inherit; font-size: 14px; line-height: 20px; }
        elm-review-queue-filters-sidebar input[boltinput][type="date"]:not(#elm2x):hover { border-color: var(--md-on-surface); }
        elm-review-queue-filters-sidebar input[boltinput][type="date"]:not(#elm2x):focus { outline: none; border: 2px solid var(--md-primary); padding: 0 9px; }
        /* tighter vertical rhythm: one-line section headers, labels beside their controls */
        elm-review-queue-filters-sidebar .bolt-stackable-sidebar-header-wrapper { padding: 12px 16px 12px 6px !important; background: #f7f3ef !important; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-body { display: block !important; padding: 12px 16px 16px !important; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-section { margin: 0 0 10px !important; padding: 14px 16px 16px !important; border-radius: 16px; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-section .title { margin: 0 0 12px !important; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-section .title-content { display: flex !important; align-items: baseline !important; gap: 8px !important; min-width: 0; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-section .title-content h3 { flex: 0 0 auto; }
        elm-review-queue-filters-sidebar bolt-stackable-sidebar-section .description { margin: 0 !important; flex: 1 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        elm-review-queue-filters-sidebar bolt-fields { gap: 14px !important; }
        elm-review-queue-filters-sidebar bolt-fields, elm-review-queue-filters-sidebar bolt-field, elm-review-queue-filters-sidebar bolt-stackable-sidebar-section-content { border: none !important; box-shadow: none !important; background: transparent !important; }
        elm-review-queue-filters-sidebar bolt-field { display: grid !important; grid-template-columns: 128px minmax(0, 1fr); align-items: center !important; column-gap: 8px !important; row-gap: 0 !important; }
        elm-review-queue-filters-sidebar .bolt-chip-list-wrapper { gap: 8px !important; }
        elm-review-queue-filters-sidebar bolt-chip-check.bolt-chip { height: 32px !important; padding: 0 12px !important; font-size: 14px !important; }
        /* the chip list / form field wrappers must never draw their own hover or focus background (only the chips do) */
        elm-review-queue-filters-sidebar bolt-chip-list:not(#elm2x),
        elm-review-queue-filters-sidebar bolt-chip-list:not(#elm2x):hover,
        elm-review-queue-filters-sidebar bolt-chip-list:not(#elm2x):focus,
        elm-review-queue-filters-sidebar bolt-chip-list:not(#elm2x):focus-within,
        elm-review-queue-filters-sidebar bolt-form-field:not(#elm2x),
        elm-review-queue-filters-sidebar bolt-form-field:not(#elm2x):hover,
        elm-review-queue-filters-sidebar bolt-form-field:not(#elm2x):focus-within,
        elm-review-queue-filters-sidebar .bolt-form-field-wrapper:not(#elm2x),
        elm-review-queue-filters-sidebar .bolt-form-field-input-wrapper:not(#elm2x),
        elm-review-queue-filters-sidebar .bolt-form-field-infix:not(#elm2x),
        elm-review-queue-filters-sidebar .bolt-chip-list-wrapper:not(#elm2x),
        elm-review-queue-filters-sidebar .bolt-chip-list-wrapper:not(#elm2x):hover { background: transparent !important; box-shadow: none !important; outline: none !important; }
        elm-review-queue-filters-sidebar .bolt-field-range-controls { display: flex !important; flex-wrap: nowrap !important; justify-content: flex-start !important; gap: 8px 16px !important; }
        elm-review-queue-filters-sidebar bolt-field .bolt-field-input { display: block !important; }
        elm-review-queue-filters-sidebar .bolt-field-range-controls bolt-form-field { flex: 0 0 auto !important; }
        elm-review-queue-filters-sidebar .bolt-field-range-controls bolt-form-field,
        elm-review-queue-filters-sidebar .bolt-field-range-controls .bolt-form-field-wrapper,
        elm-review-queue-filters-sidebar .bolt-field-range-controls .bolt-form-field-input-wrapper,
        elm-review-queue-filters-sidebar .bolt-field-range-controls .bolt-form-field-infix { min-width: 0 !important; width: auto !important; max-width: 100% !important; }
        elm-review-queue-filters-sidebar bolt-field .bolt-field-input { min-width: 0 !important; }
        elm-review-queue-filters-sidebar .bolt-field-range-controls bolt-label { text-transform: none !important; }
        elm-review-queue-filters-sidebar .bolt-field-range-controls .bolt-form-field-wrapper { display: flex !important; align-items: center !important; gap: 6px !important; }
        elm-review-queue-filters-sidebar .bolt-field-range-controls .bolt-form-field-label-wrapper { margin: 0 !important; flex: 0 0 auto; }
        elm-review-queue-filters-sidebar .bolt-field-range-controls .bolt-form-field-input-wrapper { flex: 0 0 auto; min-width: 0; }
        elm-review-queue-filters-sidebar input[boltinput][type="date"]:not(#elm2x) { height: 40px; padding: 0 12px; font-size: 14px; }
        elm-review-queue-filters-sidebar input[boltinput][type="date"]:not(#elm2x):focus { padding: 0 9px; }
        .elm2-pager { display: inline-flex; align-items: center; gap: 8px; margin-right: 12px; font: 400 14px/20px 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif; color: var(--md-on-surface-variant); }
        .elm2-pager label { display: inline-flex; align-items: center; gap: 6px; }
        .elm2-pager-input { box-sizing: border-box; width: 64px; height: 32px; padding: 0 8px; border: 1px solid var(--md-outline); border-radius: 8px; background: transparent; color: var(--md-on-surface); font: inherit; text-align: center; }
        .elm2-pager-input:hover { border-color: var(--md-on-surface); }
        .elm2-pager-input:focus { outline: none; border: 2px solid var(--md-primary); padding: 0 7px; }
        .elm2-pager .elm2-pager-go { height: 32px; padding: 0 16px; border: none; border-radius: 16px; background: var(--md-primary-container); color: var(--md-on-primary-container); font-family: inherit; font-weight: 500; font-size: 14px; line-height: 20px; cursor: pointer; transition: box-shadow .2s var(--md-ease); }
        .elm2-pager .elm2-pager-go:hover { box-shadow: var(--md-elev-1); }
        /* M3 Expressive search bar, 56 px; the header row is kept 56 px tall even while the search is closed, so nothing shifts when it opens: Element's expanded header search
           (it already slides open) and the History search (slides open the same way). Fill #F5F5F5, no outline. */
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) .bolt-form-field-input-wrapper:not(#elm2x),
        .elm2-hs-field { display: flex !important; flex-direction: row; align-items: center; box-sizing: border-box; height: 56px; min-height: 0; padding: 0 12px 0 16px; border: none !important; border-radius: 28px; background: var(--md-search-fill) !important; box-shadow: none !important; transition: box-shadow .2s var(--md-ease); }
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) .bolt-form-field-input-wrapper:not(#elm2x):focus-within,
        .elm2-hs-field:focus-within { box-shadow: none !important; }
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) .bolt-form-field-wrapper:not(#elm2x),
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) .bolt-form-field-infix:not(#elm2x),
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) bolt-form-field:not(#elm2x) { min-height: 0 !important; margin: 0 !important; padding: 0 !important; border: none !important; background: transparent !important; box-shadow: none !important; outline: none !important; }
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) .bolt-form-field-infix { flex: 1 1 auto; min-width: 0; }
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) .bolt-form-field-suffix { order: -1; display: flex !important; align-items: center !important; align-self: center !important; margin: 0 4px 0 0 !important; padding: 0 !important; height: auto !important; }
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) .bolt-form-field-suffix button { position: relative !important; display: block !important; margin: 0 !important; transform: none !important; overflow: visible !important; }
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) .bolt-form-field-suffix button bolt-icon { position: absolute !important; top: 50% !important; left: 50% !important; transform: translate(-50%, -50%) !important; margin: 0 !important; display: block !important; width: 20px !important; height: 20px !important; } /* the icon is centred in its 40px button by position, whatever baseline or line-height Element gives it */
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) .bolt-form-field-suffix button { width: 40px !important; height: 40px !important; padding: 8px !important; color: var(--md-on-surface-variant) !important; }
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) .bolt-input-element:not(#elm2x),
        .elm2-hs-field input { width: 100%; height: 56px; padding: 0 !important; border: none !important; outline: none !important; background: transparent !important; box-shadow: none !important; color: var(--md-on-surface) !important; font: 400 16px/24px 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif !important; letter-spacing: .5px; }
        bolt-expandable-search:has(.input-wrapper:not([style*="width: 0px"])) .bolt-input-element::placeholder, .elm2-hs-field input::placeholder { color: var(--md-on-surface-variant); opacity: 1; }
        .elm2-hs-field button { flex: 0 0 auto; border: none !important; outline: none; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; padding: 0 !important; border-radius: 50% !important; background: transparent !important; color: var(--md-on-surface-variant) !important; }
        .elm2-hs-field button:hover { background: color-mix(in srgb, var(--md-on-surface) 8%, transparent) !important; box-shadow: none !important; }
        .elm2-hs-field button[hidden] { display: none; }
        .elm2-hs-field svg { flex: 0 0 auto; width: 24px; height: 24px; }
        bolt-table-header-actions { min-height: 56px; align-items: center; }
        /* The History field opens like Element's own search: the icon stays put and the input area slides
           open (width + fade) while the pill hugs its content; Previous/Next fade and slide in after it. */
        .elm2-hsearch { box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; width: 100%; min-height: 56px; margin: 0 0 12px; color: var(--md-on-surface); font: 400 14px/20px 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif; }
        .elm2-hsearch .elm2-hs-field { flex: 0 0 auto; width: auto; padding: 0 8px !important; background: transparent !important; transition: background-color .25s cubic-bezier(.2, 0, 0, 1); }
        .elm2-hsearch.open .elm2-hs-field { background: var(--md-search-fill) !important; }
        .elm2-hsearch .elm2-hs-field .elm2-hs-toggle { margin: 0; }
        .elm2-hsearch .elm2-hs-wrap { display: flex; align-items: center; width: 0; overflow: hidden; opacity: 0; transition: width .3s cubic-bezier(.2, 0, 0, 1), opacity .2s linear; }
        .elm2-hsearch.open .elm2-hs-wrap { width: 182px; /* just wide enough for the hint text */ opacity: 1; transition: width .3s cubic-bezier(.2, 0, 0, 1), opacity .2s linear .08s; }
        .elm2-hsearch .elm2-hs-wrap input { flex: 1 1 auto; min-width: 0; }
        /* the padding (cancelled by the negative margin) gives the buttons' hover shadow room inside the clipping box */
        .elm2-hsearch .elm2-hs-actions { display: flex; gap: 8px; box-sizing: border-box; max-width: 0; padding: 6px 8px 10px 0; margin: -6px -8px -10px 0; overflow: hidden; opacity: 0; visibility: hidden; transition: max-width .3s cubic-bezier(.2, 0, 0, 1), padding-left .3s cubic-bezier(.2, 0, 0, 1), opacity .15s linear, visibility 0s .3s; }
        .elm2-hsearch.open .elm2-hs-actions { max-width: 356px; padding-left: 12px; opacity: 1; visibility: visible; transition: max-width .3s cubic-bezier(.2, 0, 0, 1), padding-left .3s cubic-bezier(.2, 0, 0, 1), opacity .2s linear .12s, visibility 0s; }
        .elm2-hsearch:not(.open) .elm2-hs-status { display: none; }
        .elm2-hsearch .elm2-hs-status:not(:empty) { animation: elm2HsFade .2s linear; }
        @keyframes elm2HsFade { from { opacity: 0; } to { opacity: 1; } }
        .elm2-hsearch:not(.open) .elm2-hs-field:focus-within { box-shadow: none !important; }
        /* in the header row, just left of the pager (same spot as the review queue's search icon) */
        .elm2-hsearch.inline { display: inline-flex; flex: 0 1 auto; flex-wrap: wrap; justify-content: flex-end; row-gap: 4px; width: auto; min-width: 0; margin: 0 8px 0 auto; vertical-align: middle; }
        .elm2-hsearch.inline .elm2-hs-status { order: -1; flex: 0 1 auto; min-width: 0; max-width: 420px; margin: 0 16px 0 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; }
        .elm2-hsearch.inline .elm2-hs-status:empty { display: none; }
        /* On a narrow window the top bar wraps instead of squishing: the pager drops under the header row,
           Element's own labels stay on one line, and the status text is what gives way (it truncates). */
        .bolt-table-top-bar:has(.elm2-hsearch) { flex-wrap: wrap; row-gap: 4px; }
        .bolt-table-top-bar:has(.elm2-hsearch) > bolt-table-header { flex: 1 1 auto; min-width: 0; }
        .bolt-table-top-bar:has(.elm2-hsearch) .bolt-table-header-wrapper { display: flex; align-items: center; width: 100%; }
        .bolt-table-top-bar:has(.elm2-hsearch) .bolt-table-header-wrapper > div:first-child { flex: none; white-space: nowrap; margin-right: 12px; }
        .bolt-table-top-bar:has(.elm2-hsearch) .bolt-table-header-wrapper > div:last-child { display: flex; flex: 1 1 0; justify-content: flex-end; min-width: 0; }
        .bolt-table-top-bar:has(.elm2-hsearch) .bolt-table-header-pagination { flex: none; margin-left: auto; white-space: nowrap; }
        .bolt-table-top-bar:has(.elm2-hsearch) .mat-mdc-paginator-range-actions { flex-wrap: nowrap; white-space: nowrap; }
        .elm2-hsearch .elm2-hs-prev, .elm2-hsearch .elm2-hs-next { white-space: nowrap; height: 48px; padding: 0 20px; border: none; border-radius: 24px; background: var(--md-primary-container); color: var(--md-on-primary-container); font: 500 14px/20px 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif; cursor: pointer; transition: box-shadow .2s var(--md-ease); }
        .elm2-hsearch .elm2-hs-prev:hover:not(:disabled), .elm2-hsearch .elm2-hs-next:hover:not(:disabled) { box-shadow: var(--md-elev-1); }
        .elm2-hsearch .elm2-hs-prev:disabled, .elm2-hsearch .elm2-hs-next:disabled { opacity: .45; cursor: default; }
        .elm2-hsearch .elm2-hs-status { flex-basis: 100%; color: var(--md-on-surface); font-size: 16px; line-height: 24px; }
        /* the match highlight: one rounded box drawn over the row, fixed to the page (see histPlaceHit) */
        .elm2-hit-box { position: fixed; box-sizing: border-box; z-index: 100; pointer-events: none; border: 3px solid var(--md-primary); border-radius: 16px; background: color-mix(in srgb, var(--md-primary) 10%, transparent); animation: elm2HsFade .2s linear; }
        #elm2-pick-compare-bar {
            display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
            padding: 12px 16px; margin: 0 0 12px;
            background: #fff; border: none; border-radius: 12px;
            box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.12); /* a thin outline: at rest it sits on the white Records card */
            font-family: 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif;
            /* Pinned under the Previous / position / Next bar while the field list scrolls (the script sets top to that bar's
               height, injectPickComparisonBar). */
            position: sticky; top: 56px; z-index: 19; box-sizing: border-box;
        }
        /* Element451's form clips its content with overflow: hidden, which makes it a scroll container and stops anything inside from
           sticking to the panel. overflow: clip clips the same way without that; flow-root keeps the block formatting context. */
        form.diff-form:has(> #elm2-pick-compare-bar) { overflow: clip !important; display: flow-root !important; }
        #elm2-pick-compare-bar.stuck { box-shadow: 0 -8px 0 #fff, 0 0 0 1px rgba(0, 0, 0, 0.12), 0 4px 12px rgba(0, 0, 0, 0.18); } /* only while pinned: the white strip hides rows passing behind the gap */
        #elm2-pick-compare-count { font-size: 14px; line-height: 20px; letter-spacing: .25px; color: var(--md-on-surface-variant); flex: 1 1 auto; min-width: 160px; }
        #elm2-pick-compare-bar button {
            height: 40px; padding: 0 24px; border-radius: 20px; box-sizing: border-box;
            background: transparent; border: 1px solid var(--md-outline); color: var(--md-primary);
            font: 500 14px/20px 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif; letter-spacing: .1px;
            cursor: pointer; transition: background-color .2s var(--md-ease);
        }
        #elm2-pick-compare-bar #elm2-use-ai-btn { border-color: var(--elm2-bolt-blue, #1976d2); color: var(--elm2-bolt-blue, #1976d2); }
        #elm2-pick-compare-bar #elm2-use-ai-btn:hover { background: rgba(25, 118, 210, 0.08); background: color-mix(in srgb, var(--elm2-bolt-blue, #1976d2) 8%, transparent); }
        #elm2-pick-compare-bar #elm2-use-script-btn { border-color: #ef6c00; color: #ef6c00; }
        #elm2-pick-compare-bar #elm2-use-script-btn:hover { background: rgba(239, 108, 0, 0.08); }
        #elm2-pick-compare-bar button:active { background-color: rgba(0, 0, 0, 0.1); }
        #elm2-pick-compare-bar button:focus-visible { outline: 2px solid var(--md-primary); outline-offset: 2px; }
        #elm2-pick-compare-bar button:disabled { opacity: .38; cursor: default; background: transparent; }
        /* --- Pick comparison colors (light semi-transparent fill + saturated border,
               replacing Element451's own blue; its overlay pseudo-elements are hidden).
               Agreement row: the value both agreed on stays green (even if you then select the other one,
               which just gets Element451's normal blue).
               Conflict row (our pick differs from Bolt's): the two values are colored by
               who picked them — Element451's blue = Bolt's pick, orange = ours.
               Rows where our rules have no opinion keep Element451's default styling. --- */
        body .diff-row button.diff-value-button.elm2-agree-pick {
            background: rgba(67, 160, 71, 0.22) !important;
            border: 2px solid #2e7d32 !important;
            box-shadow: none !important;
            outline: none !important;
            color: #212121 !important;
        }
        body .diff-row button.diff-value-button.elm2-agree-pick * {
            background: transparent !important;
            color: #212121 !important;
        }
        body .diff-row button.diff-value-button.elm2-agree-pick::before,
        body .diff-row button.diff-value-button.elm2-agree-pick::after {
            background: transparent !important;
            border-color: #2e7d32 !important;
            box-shadow: none !important;
            opacity: 0 !important;
        }
        body .diff-row button.diff-value-button.elm2-pick-bolt {
            background: rgba(25, 118, 210, 0.22) !important;
            background: color-mix(in srgb, var(--elm2-bolt-blue, #1976d2) 22%, transparent) !important;
            border: 2px solid var(--elm2-bolt-blue, #1976d2) !important;
            box-shadow: none !important;
            outline: none !important;
            color: #212121 !important;
        }
        body .diff-row button.diff-value-button.elm2-pick-bolt * {
            background: transparent !important;
            color: #212121 !important;
        }
        body .diff-row button.diff-value-button.elm2-pick-bolt::before,
        body .diff-row button.diff-value-button.elm2-pick-bolt::after {
            background: transparent !important;
            border-color: var(--elm2-bolt-blue, #1976d2) !important;
            box-shadow: none !important;
            opacity: 0 !important;
        }
        body .diff-row button.diff-value-button.elm2-pick-ours {
            background: rgba(239, 108, 0, 0.22) !important;
            border: 2px solid #ef6c00 !important;
            box-shadow: none !important;
            outline: none !important;
            color: #212121 !important;
        }
        body .diff-row button.diff-value-button.elm2-pick-ours * {
            background: transparent !important;
            color: #212121 !important;
        }
        body .diff-row button.diff-value-button.elm2-pick-ours::before,
        body .diff-row button.diff-value-button.elm2-pick-ours::after {
            background: transparent !important;
            border-color: #ef6c00 !important;
            box-shadow: none !important;
            opacity: 0 !important;
        }
        /* Hover preview of "Use Bolt AI picks" / "Use our picks": on the rows that button would
               change, every value is neutral and the value it would select gets the blue
               highlight (the green / blue / orange pick colours are hidden meanwhile). */
        body.elm2-previewing .diff-row.elm2-preview-row button.diff-value-button {
            background: transparent !important;
            border: 2px solid rgba(0, 0, 0, 0.12) !important;
            box-shadow: none !important;
            outline: none !important;
            color: #212121 !important;
        }
        body.elm2-previewing .diff-row.elm2-preview-row button.diff-value-button * { background: transparent !important; color: #212121 !important; }
        body.elm2-previewing .diff-row.elm2-preview-row button.diff-value-button::before,
        body.elm2-previewing .diff-row.elm2-preview-row button.diff-value-button::after {
            background: transparent !important; box-shadow: none !important; opacity: 0 !important;
        }
        body.elm2-previewing .diff-row.elm2-preview-row button.diff-value-button.elm2-preview-pick {
            background: rgba(25, 118, 210, 0.22) !important;
            background: color-mix(in srgb, var(--elm2-bolt-blue, #1976d2) 22%, transparent) !important;
            border: 2px solid var(--elm2-bolt-blue, #1976d2) !important;
        }
        /* Applicant side (Application / Cal State Apply entries): when found, the
               "follow the applicant" rule drives the picks, so mark that contact's card. */
        .contact-card.elm2-applicant-card {
            background-color: #fff9c4 !important;
            outline: 3px solid #f9a825;
            outline-offset: -3px;
        }
        #elm2-applicant-row-mark {
            position: absolute;
            box-sizing: border-box;
            border: 3px solid #e65100;
            border-radius: 4px;
            background: rgba(249, 168, 37, 0.30);
            pointer-events: none;
            z-index: 3;
        }
        #elm2-applicant-outline {
            position: absolute;
            box-sizing: border-box;
            border: 2px solid #f9a825;
            border-radius: 4px;
            pointer-events: none;
            z-index: 2;
        }
        /* --- Material 3 style "Hide matching items" switch (also used for Element451's two "skip merge completion screen" switches).
               40x24 pill track; off = outlined track with a small 12px thumb,
               on = filled track with an 18px white thumb and a check mark.
               Element451's own MDC track/thumb internals are hidden and the visuals are
               drawn with the button's pseudo-elements; the button itself (click, keyboard,
               aria) is untouched. --- */
        bolt-slide-toggle:is(.hide-matching-items-toggle, .skip-merge-completion-toggle, .merge-completion-skip-toggle) button.mdc-switch {
            position: relative !important;
            width: 40px !important;
            min-width: 40px !important;
            height: 24px !important;
            padding: 0 !important;
            box-sizing: border-box !important;
            border-radius: 12px !important;
            border: 2px solid #73777f !important;
            background: #e6e1db !important;
            transition: background-color 0.2s, border-color 0.2s;
        }
        bolt-slide-toggle:is(.hide-matching-items-toggle, .skip-merge-completion-toggle, .merge-completion-skip-toggle) button.mdc-switch.mdc-switch--selected {
            background: var(--md-primary) !important;
            border-color: var(--md-primary) !important;
        }
        bolt-slide-toggle:is(.hide-matching-items-toggle, .skip-merge-completion-toggle, .merge-completion-skip-toggle) button.mdc-switch .mdc-switch__track,
        bolt-slide-toggle:is(.hide-matching-items-toggle, .skip-merge-completion-toggle, .merge-completion-skip-toggle) button.mdc-switch .mdc-switch__handle-track {
            display: none !important;
        }
        bolt-slide-toggle:is(.hide-matching-items-toggle, .skip-merge-completion-toggle, .merge-completion-skip-toggle) button.mdc-switch::before {
            content: "";
            position: absolute;
            top: 50%;
            left: 4px;
            width: 12px;
            height: 12px;
            margin-top: -6px;
            border-radius: 50%;
            background: #73777f;
            transition: left 0.2s, width 0.2s, height 0.2s, margin-top 0.2s, background-color 0.2s;
        }
        bolt-slide-toggle:is(.hide-matching-items-toggle, .skip-merge-completion-toggle, .merge-completion-skip-toggle) button.mdc-switch.mdc-switch--selected::before {
            left: 17px;
            width: 18px;
            height: 18px;
            margin-top: -9px;
            background: #fff;
        }
        bolt-slide-toggle:is(.hide-matching-items-toggle, .skip-merge-completion-toggle, .merge-completion-skip-toggle) button.mdc-switch.mdc-switch--selected::after {
            content: "";
            position: absolute;
            left: 24px;
            top: 4px;
            width: 4px;
            height: 8px;
            border: solid var(--md-primary);
            border-width: 0 2px 2px 0;
            transform: rotate(45deg);
        }
        /* Score chips: Medium and Low get the same solid look as High (which is left
               exactly as Element451 draws it), in orange and red. Element451 sets each
               level's fill with its own !important rule, so these selectors are
               deliberately far more specific than that (the repeated
               class only raises specificity). */
        html body elm-deduplication-score-chip bolt-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip-medium {
            background-color: #ef6c00 !important;
            border-color: #ef6c00 !important;
            color: #fff !important;
        }
        html body elm-deduplication-score-chip bolt-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip-low {
            background-color: #d32f2f !important;
            border-color: #d32f2f !important;
            color: #fff !important;
        }
        html body elm-deduplication-score-chip bolt-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip-medium .bolt-chip-text,
        html body elm-deduplication-score-chip bolt-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip.score-chip-low .bolt-chip-text {
            color: #fff !important;
        }
        bolt-slide-toggle:is(.hide-matching-items-toggle, .skip-merge-completion-toggle, .merge-completion-skip-toggle) label.mdc-label {
            margin-left: 12px !important;
            padding-left: 0 !important;
        }
        /* Pin the Previous / position / Next bar to the top of the review panel while the
               field list scrolls. --elm2-nav-top leaves room for Element451's own title bar
               when that is sticky too. */
        .review-queue-nav {
            position: sticky !important;
            top: var(--elm2-nav-top, 0px);
            z-index: 20;
            background: #fff;
            box-shadow: 0 1px 0 rgba(0, 0, 0, 0.08);
        }
        /* --- Merge counter / settings pane (unchanged from classic script; the
               top navbar — .bolt-navigation-right / elm-universal-search — was not
               redesigned) --- */
        #elm-controls-wrapper { display: flex; align-items: center; gap: 12px; margin-right: 16px; position: relative; }
        /* tonal assist-chip style pill (merge counter; the DB badge in database-v2 matches) */
        #elm-counter-wrapper { order: 2; display: flex; align-items: center; gap: 4px; height: 36px; box-sizing: border-box; padding: 0 8px 0 16px; background: var(--md-primary-container); color: var(--md-on-primary-container); border: none; border-radius: 18px; }
        /* next to the Database pill (see database-v2.js) the two form one pair: big outer corners, small inner ones, 2px apart */
        #elm-controls-wrapper:has(#elm-db-size-badge) #elm-counter-wrapper { margin-left: -10px; border-radius: 4px 18px 18px 4px; }
        #elm-merge-counter b { font-weight: 700; font-size: 15px; font-variant-numeric: tabular-nums; }
        #elm-controls-wrapper #elm-settings-btn { order: 3; }
        #elm-merge-counter { font: 500 14px/20px 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif; letter-spacing: .1px; color: inherit; padding: 0; white-space: nowrap; }
        #elm-reset-btn { width: 24px; height: 24px; padding: 0; display: flex; align-items: center; justify-content: center; background: transparent; border: none; border-radius: 50%; color: inherit; cursor: pointer; font-size: 16px; line-height: 1; transition: background-color .2s var(--md-ease), color .2s var(--md-ease); }
        #elm-reset-btn:hover { background-color: color-mix(in srgb, var(--md-on-primary-container) 12%, transparent); }
        /* standard icon button (40px, state layer) */
        #elm-settings-btn { width: 40px; height: 40px; padding: 0; display: flex; align-items: center; justify-content: center; background: transparent; border: none; border-radius: 50%; color: #fff; cursor: pointer; font-size: 22px; line-height: 1; transition: background-color .2s var(--md-ease); }
        #elm-settings-btn:hover { background-color: rgba(255, 255, 255, .12); }
        #elm-settings-btn:active { background-color: rgba(255, 255, 255, .18); }
        #elm-settings-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
        /* modal side sheet */
        #elm-settings-overlay { display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0, 0, 0, .32); z-index: 9998; }
        #elm-settings-overlay.open { display: block; }
        #elm-settings-pane { position: fixed; top: 0; right: -400px; width: 360px; max-width: 100vw; height: 100%; box-sizing: border-box; background: var(--md-surface-container-low); color: var(--md-on-surface); border-radius: 40px 0 0 40px; box-shadow: var(--md-elev-3); z-index: 9999; transition: right .3s var(--md-ease); overflow-y: auto; font-family: 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif; }
        #elm-settings-pane.open { right: 0; }
        /* Header: the close button is a tonal circle at the top left, concentric with the panel's 40px corner: a 32px circle (radius 16) sits 24px from both edges (its left edge lines up with the containers below, which are 24px in), so the gap to the curve is 40 - 16 = 24px all the way round */
        #elm-settings-pane .settings-header { display: flex; align-items: center; gap: 14px; padding: 24px 16px 8px 24px; }
        #elm-settings-pane .settings-title { font-size: 22px; line-height: 28px; font-weight: 400; }
        #elm-settings-pane .elm-item .settings-build { font-size: 13px; line-height: 18px; letter-spacing: .25px; color: var(--md-on-surface-variant); padding: 6px 0; } /* same as the description text */
        #elm-settings-pane .settings-build { font-size: 12px; line-height: 16px; letter-spacing: .5px; color: var(--md-on-surface-variant); }
        #elm-settings-close { width: 32px; height: 32px; flex: none; padding: 0; display: flex; align-items: center; justify-content: center; background: var(--md-surface-container-high); border: none; border-radius: 50%; color: var(--md-on-surface); cursor: pointer; transition: background-color .2s var(--md-ease); }
        #elm-settings-close svg { width: 18px; height: 18px; fill: currentColor; }
        #elm-settings-close:hover { background: var(--md-surface-container-highest); }
        #elm-settings-close:focus-visible { outline: 2px solid var(--md-primary); }
        #elm-settings-pane .settings-body { padding: 0 24px 24px; }
        #elm-settings-pane .settings-body > .settings-section-title:first-child { margin-top: 4px; }
        #elm-settings-pane .elm-install { position: relative; margin: 4px 0 0; padding: 16px; border-radius: 24px; background: var(--md-primary-container); color: var(--md-on-primary-container); }
        #elm-settings-pane .elm-install[hidden] { display: none; }
        #elm-settings-pane .elm-install-title { font-size: 16px; line-height: 24px; font-weight: 500; letter-spacing: .1px; padding-right: 32px; margin-bottom: 4px; }
        #elm-settings-pane .elm-install p { margin: 0 0 12px; font-size: 14px; line-height: 20px; letter-spacing: .25px; }
        #elm-settings-pane .elm-install-btn { height: 40px; padding: 0 24px; border: none; border-radius: 20px; background: var(--md-primary); color: #fff; font: 500 14px/20px 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif; letter-spacing: .1px; cursor: pointer; transition: border-radius .25s var(--md-ease), box-shadow .2s var(--md-ease); }
        #elm-settings-pane .elm-install-btn:hover { border-radius: 12px; box-shadow: var(--md-elev-1, 0 1px 3px rgba(0,0,0,.25)); }
        #elm-settings-pane .elm-install-btn:focus-visible, #elm-settings-pane .elm-install-x:focus-visible { outline: 2px solid var(--md-on-primary-container); outline-offset: 2px; }
        #elm-settings-pane .elm-install-x { position: absolute; top: 8px; right: 8px; width: 32px; height: 32px; padding: 0; display: flex; align-items: center; justify-content: center; border: none; border-radius: 50%; background: transparent; color: inherit; cursor: pointer; }
        #elm-settings-pane .elm-install-x:hover { background: color-mix(in srgb, var(--md-on-primary-container) 12%, transparent); }
        #elm-settings-pane .elm-install-x svg { width: 18px; height: 18px; fill: currentColor; }
        #elm-settings-pane .settings-section-title { font-size: 14px; line-height: 20px; font-weight: 500; letter-spacing: .1px; color: var(--md-primary-text); text-transform: none; margin: 24px 0 4px; }
        /* M3 Expressive list: each setting is its own container, 2px apart; the first and last of a group get the large outer corners */
        #elm-settings-pane .elm-list { display: flex; flex-direction: column; gap: 2px; }
        #elm-settings-pane .elm-item { background: var(--md-item-container, #fffbf8); padding: 4px 16px 6px; border-radius: 6px; }
        #elm-settings-pane .elm-item:first-child { border-radius: 20px 20px 6px 6px; }
        #elm-settings-pane .elm-item:last-child { border-radius: 6px 6px 20px 20px; }
        #elm-settings-pane .elm-item:only-child { border-radius: 20px; }
        #elm-settings-pane .elm-item .setting-row { padding: 4px 0; }
        #elm-settings-pane .elm-item .elm-level-desc { margin: 0 0 4px; min-height: 0; }
        #elm-settings-pane .elm-item .elm-level-desc:empty:not(.elm-desc-2) { display: none; }
        #elm-settings-pane .elm-item .elm-level-desc.elm-desc-2 { min-height: 36px; } /* two lines kept for the text that changes with the option, so nothing below it jumps */
        #elm-settings-pane .setting-row { display: flex; justify-content: space-between; align-items: center; min-height: 56px; padding: 8px 0; border: none; gap: 16px; }
        #elm-settings-pane .setting-row label { font-size: 16px; line-height: 24px; letter-spacing: .5px; color: var(--md-on-surface); }
        /* outlined select */
        #elm-settings-pane select, #elm-settings-pane input[type=number] { height: 40px; padding: 0 12px; box-sizing: border-box; background: transparent; color: var(--md-on-surface); border: 1px solid var(--md-outline); border-radius: 8px; font: 400 14px/20px 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif; }
        #elm-settings-pane select:hover { border-color: var(--md-on-surface); }
        #elm-settings-pane select:focus { outline: none; border: 2px solid var(--md-primary); padding: 0 9px; }
        /* Material 3 style switches for the settings pane (same look as the restyled
               "Hide matching items" toggle): 40x24 pill, small thumb off, filled track
               with a white check thumb on. */
        /* M3 switch: 52x32 track with a 2px outline, a 16px handle (24px with a check when on, 28px while pressed) */
        .elm-toggle-switch { position: relative; width: 52px; height: 32px; flex-shrink: 0; }
        .elm-toggle-switch input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; z-index: 1; }
        .elm-toggle-slider {
            position: absolute; inset: 0; box-sizing: border-box;
            border: 2px solid #73777f; border-radius: 16px; background: #e6e1db;
            transition: background-color 0.2s, border-color 0.2s;
        }
        .elm-toggle-slider::before {
            content: ""; position: absolute; top: 50%; left: 6px;
            width: 16px; height: 16px; margin-top: -8px; border-radius: 50%; background: #73777f;
            transition: left 0.25s var(--md-ease), width 0.2s var(--md-ease), height 0.2s var(--md-ease), margin-top 0.2s var(--md-ease), background-color 0.2s;
        }
        .elm-toggle-switch input:active + .elm-toggle-slider::before { left: 2px; width: 28px; height: 28px; margin-top: -14px; }
        .elm-toggle-switch input:checked + .elm-toggle-slider {
            background: var(--md-primary); border-color: var(--md-primary);
        }
        .elm-toggle-switch input:checked + .elm-toggle-slider::before {
            left: 22px; width: 24px; height: 24px; margin-top: -12px; background: #fff;
        }
        .elm-toggle-switch input:checked:active + .elm-toggle-slider::before { left: 18px; width: 28px; height: 28px; margin-top: -14px; }
        .elm-toggle-switch input:checked + .elm-toggle-slider::after {
            content: ""; position: absolute; left: 34px; top: 50%; width: 5px; height: 10px;
            border: solid var(--md-primary); border-width: 0 2px 2px 0; transform: translate(-50%, -62%) rotate(45deg);
        }
        .elm-toggle-switch input:disabled { cursor: default; }
        #elm-settings-pane .setting-row.elm-seg-head { min-height: 32px; padding-bottom: 0; }
        #elm-settings-pane .setting-row.elm-action-row { min-height: 44px; }
        #elm-settings-pane #elm-actions-desc { white-space: pre-line; }
        #elm-settings-pane #elm-merge-countdown { width: 150px; min-width: 0; }
        /* Material 3 checkboxes (Allowed departments) */
        #elm-settings-pane .elm-checks { display: flex; flex-direction: column; align-items: flex-start; gap: 0; padding: 4px 0 2px; } /* listed one under the other */
        #elm-settings-pane .elm-check { position: relative; display: inline-flex; align-items: center; gap: 12px; min-height: 40px; cursor: pointer; font-size: 16px; line-height: 24px; letter-spacing: .5px; color: var(--md-on-surface); }
        #elm-settings-pane .elm-check input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; z-index: 1; }
        #elm-settings-pane .elm-check-box { position: relative; flex: none; width: 18px; height: 18px; box-sizing: border-box; border: 2px solid var(--md-on-surface-variant); border-radius: 2px; transition: background-color .15s var(--md-ease), border-color .15s var(--md-ease); }
        #elm-settings-pane .elm-check-box::after { content: ''; position: absolute; left: 4px; top: 0; width: 5px; height: 10px; box-sizing: border-box; border: solid #fff; border-width: 0 2px 2px 0; transform: rotate(45deg) scale(0); transition: transform .15s var(--md-ease); }
        #elm-settings-pane .elm-check input:checked + .elm-check-box { background: var(--md-primary); border-color: var(--md-primary); }
        #elm-settings-pane .elm-check input:checked + .elm-check-box::after { transform: rotate(45deg) scale(1); }
        #elm-settings-pane .elm-check input:focus-visible + .elm-check-box { outline: 2px solid var(--md-primary); outline-offset: 3px; }
        #elm-settings-pane .elm-seg { display: flex; height: 40px; margin: 4px 0 8px; border: 1px solid var(--md-outline); border-radius: 20px; overflow: hidden; }
        #elm-settings-pane .elm-seg button { flex: 1; display: flex; align-items: center; justify-content: center; border: none; border-left: 1px solid var(--md-outline); background: transparent; color: var(--md-on-surface); font-family: inherit; font-weight: 500; font-size: 14px; line-height: 20px; letter-spacing: .1px; cursor: pointer; transition: background-color .2s var(--md-ease); }
        #elm-settings-pane .elm-seg.elm-seg-disabled { opacity: .38; }
        #elm-settings-pane .elm-seg button:disabled { cursor: default; }
        #elm-settings-pane .elm-seg button:first-child { border-left: none; }
        #elm-settings-pane .elm-seg button:hover { background: rgba(0, 0, 0, .06); }
        #elm-settings-pane .elm-seg button[aria-checked="true"] { background: var(--md-primary-container); color: var(--md-on-primary-container); }
        #elm-settings-pane .elm-seg button[aria-checked="true"]::before { content: ''; width: 10px; height: 5px; margin: -3px 8px 0 0; border-left: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(-45deg); }
        #elm-settings-pane .elm-level-desc { min-height: 36px; /* two lines reserved so the controls below do not jump */ font-size: 13px; line-height: 18px; letter-spacing: .25px; color: var(--md-on-surface-variant); margin: 0 0 8px; }
        .elm-toggle-switch input:focus-visible + .elm-toggle-slider { outline: 2px solid var(--md-primary); outline-offset: 2px; }
    `;
    const styleEl = document.createElement('style');
    styleEl.textContent = css;
    document.head.appendChild(styleEl);

    // =========================================================
    // ADDRESS COMPARER (pure text logic — unchanged from the classic script)
    // =========================================================
    const AddressComparer = {
        countryVariations: [
            'united states of america', 'united states', 'usa', 'us', 'u.s.a.', 'u.s.'
        ],
        hasCountry(rawAddress) {
            if (!rawAddress) return false;
            const lower = rawAddress.toLowerCase();
            return this.countryVariations.some(country => lower.includes(country));
        },
        cleanAddress(rawAddress) {
            if (!rawAddress) return '';
            let addr = rawAddress.trim();
            addr = addr.replace(/^Home,\s*/i, '');
            addr = addr.replace(/^[,\s]+|[,\s]+$/g, '');
            addr = addr.replace(/,?\s*with\s+geo\s+location\s*$/i, '');
            addr = addr.replace(/[,\s]+$/, '');
            for (const country of this.countryVariations) {
                const regex = new RegExp(',?\\s*' + country.replace(/\./g, '\\.') + '\\s*,?\\s*$', 'i');
                addr = addr.replace(regex, '');
            }
            addr = addr.replace(/\s+/g, ' ');
            addr = addr.replace(/\s*,\s*/g, ', ');
            addr = addr.replace(/,\s*,/g, ',');
            addr = addr.replace(/\s*\.\s*/g, '. ');
            addr = addr.trim().replace(/[,\s]+$/, '');
            return addr;
        },
        normalizeStreet(street) {
            if (!street) return '';
            let s = street.toLowerCase().trim();
            const directions = {
                'north': 'n', 'south': 's', 'east': 'e', 'west': 'w',
                'northeast': 'ne', 'northwest': 'nw', 'southeast': 'se', 'southwest': 'sw'
            };
            const streetTypes = {
                'street': 'st', 'avenue': 'ave', 'boulevard': 'blvd', 'drive': 'dr',
                'road': 'rd', 'lane': 'ln', 'court': 'ct', 'circle': 'cir',
                'trail': 'trl', 'way': 'way', 'place': 'pl', 'parkway': 'pkwy',
                'highway': 'hwy', 'terrace': 'ter'
            };
            for (const [full, abbr] of Object.entries(directions)) {
                s = s.replace(new RegExp('\\b' + full + '\\b', 'g'), abbr);
            }
            for (const [full, abbr] of Object.entries(streetTypes)) {
                s = s.replace(new RegExp('\\b' + full + '\\b', 'g'), abbr);
            }
            s = s.replace(/\./g, '').replace(/\s+/g, ' ').trim();
            return s;
        },
        normalizeForFuzzy(str) {
            if (!str) return '';
            return str.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
        },
        editDistance(a, b) {
            if (a === b) return 0;
            if (!a.length) return b.length;
            if (!b.length) return a.length;
            const matrix = [];
            for (let i = 0; i <= b.length; i++) matrix[i] = [i];
            for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
            for (let i = 1; i <= b.length; i++) {
                for (let j = 1; j <= a.length; j++) {
                    const cost = a[j - 1] === b[i - 1] ? 0 : 1;
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j - 1] + cost
                    );
                }
            }
            return matrix[b.length][a.length];
        },
        stringSimilarity(str1, str2) {
            const s1 = this.normalizeForFuzzy(str1);
            const s2 = this.normalizeForFuzzy(str2);
            if (s1 === s2) return 1;
            if (!s1 || !s2) return 0;
            const maxLen = Math.max(s1.length, s2.length);
            return 1 - (this.editDistance(s1, s2) / maxLen);
        },
        extractUnit(addressStr) {
            if (!addressStr) return null;
            const str = addressStr.toLowerCase();
            const patterns = [
                /(?:apt|apartment)\.?\s*#?\s*([a-z0-9-]+)/i,
                /(?:unit|ste|suite)\.?\s*#?\s*([a-z0-9-]+)/i,
                /(?:spc|space)\.?\s*#?\s*([a-z0-9-]+)/i,
                /(?:bldg|building|fl|floor|rm|room)\.?\s*#?\s*([a-z0-9-]+)/i,
                /#\s*([a-z0-9-]+)/i
            ];
            for (const pattern of patterns) {
                const match = str.match(pattern);
                if (match) return match[1].replace(/^#/, '').trim();
            }
            return null;
        },
        hasUnitInfo(addressStr) {
            if (!addressStr) return false;
            return /(?:apt|apartment|unit|ste|suite|spc|space)\.?\s*#?\s*[a-z0-9]/i.test(addressStr) ||
                   /#\s*[a-z0-9]/i.test(addressStr);
        },
        extractCity(addressStr) {
            if (!addressStr) return null;
            const cleaned = this.cleanAddress(addressStr);
            const parts = cleaned.split(',').map(p => p.trim()).filter(p => p);
            for (let i = parts.length - 1; i >= 0; i--) {
                const part = parts[i];
                if (part.length === 2 || /\d/.test(part)) continue;
                if (/\b(st|ave|blvd|dr|rd|ln|ct|cir|trl|way|pl)\b/i.test(part)) continue;
                return part.toLowerCase().trim();
            }
            return null;
        },
        hasDuplicateComponents(addressStr) {
            if (!addressStr) return false;
            const cleaned = this.cleanAddress(addressStr);
            const normalized = this.normalizeStreet(cleaned);
            let parts;
            if (cleaned.includes(',')) {
                parts = normalized.split(',').map(p => p.trim().toLowerCase()).filter(p => p);
            } else {
                const typeBreak = normalized.match(/^(.+?\b(?:st|ave|blvd|dr|rd|ln|ct|cir|trl|way|pl|pkwy|hwy|ter)\b\.?)(\s+.+)?$/i);
                if (typeBreak && typeBreak[2]) {
                    parts = [typeBreak[1].trim().toLowerCase(), typeBreak[2].trim().toLowerCase()];
                } else {
                    parts = [normalized.toLowerCase()];
                }
            }
            const seenParts = [];
            for (const part of parts) {
                if (part.length <= 3) { seenParts.push(part); continue; }
                for (const prev of seenParts) {
                    if (prev.length <= 3) continue;
                    if (part === prev || this.stringSimilarity(part, prev) > 0.8) {
                        return true;
                    }
                }
                seenParts.push(part);
            }
            const streetPattern = /(\d+[a-z]?\s+(?:[a-z]+\.?\s+)*[a-z]+)/gi;
            const streetMatches = normalized.match(streetPattern) || [];
            if (streetMatches.length >= 2) {
                for (let i = 0; i < streetMatches.length; i++) {
                    for (let j = i + 1; j < streetMatches.length; j++) {
                        const sim = this.stringSimilarity(streetMatches[i], streetMatches[j]);
                        if (sim > 0.75) return true;
                    }
                }
            }
            const city = this.extractCity(addressStr);
            if (city && city.length > 3) {
                const cityNorm = this.normalizeForFuzzy(city);
                let cityCount = 0;
                for (const part of parts) {
                    const partNorm = this.normalizeForFuzzy(part);
                    if (partNorm.includes(cityNorm) || (cityNorm.includes(partNorm) && partNorm.length > 3) ||
                        this.stringSimilarity(partNorm, cityNorm) > 0.8) {
                        cityCount++;
                    }
                }
                if (cityCount < 2) {
                    const cityRegex = new RegExp(city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
                    const fullMatches = normalized.match(cityRegex);
                    if (fullMatches && fullMatches.length >= 2) cityCount = fullMatches.length;
                }
                if (cityCount >= 2) return true;
            }
            const unitPattern = /(?:apt|apartment|unit|spc|space|ste|suite|#)\s*#?\s*([a-z0-9]+)/gi;
            const unitMatches = [];
            let match;
            while ((match = unitPattern.exec(normalized)) !== null) {
                unitMatches.push(match[1].toLowerCase());
            }
            if (unitMatches.length >= 2 && new Set(unitMatches).size < unitMatches.length) return true;
            return false;
        },
        parseAddress(addressStr) {
            const cleaned = this.cleanAddress(addressStr);
            let parsed = {};
            const parts = cleaned.split(',').map(p => p.trim()).filter(p => p);
            const parseStreetPart = (streetPart) => {
                // A street chunk with no comma after it can still carry "<state> <zip>" and a bare unit
                // ("1234 Main St Apt 5 Ca 92000"): peel those off so the street parses cleanly.
                const szTail = streetPart.match(/\s+([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)\s*$/);
                if (szTail) {
                    if (!parsed.state) parsed.state = szTail[1];
                    if (!parsed.zip) parsed.zip = szTail[2];
                    streetPart = streetPart.substring(0, szTail.index).trim();
                }
                const bareUnit = streetPart.match(/^(\d+[A-Za-z]?\s+(?:\S+\s+)+?(?:st|street|ave|avenue|blvd|boulevard|dr|drive|rd|road|ln|lane|ct|court|cir|circle|trl|trail|way|pl|place|pkwy|parkway|hwy|highway|ter|terrace)\.?)\s+((?=[a-z0-9-]*\d)[a-z0-9-]{1,5})$/i);
                if (bareUnit) {
                    parsed.sec_unit_num = bareUnit[2].toLowerCase();
                    streetPart = bareUnit[1];
                }
                const unitPatterns = [
                    /\s+(?:apt|apartment|unit|ste|suite|spc|space)\.?\s*#?\s*[a-z0-9-]+$/i,
                    /\s+#\s*[a-z0-9-]+$/i
                ];
                for (const up of unitPatterns) {
                    streetPart = streetPart.replace(up, '');
                }
                const streetMatch = streetPart.match(/^(\d+[A-Za-z]?)\s+(.+)/);
                if (streetMatch) {
                    parsed.number = streetMatch[1];
                    let remainder = streetMatch[2].trim();
                    const prefixMatch = remainder.match(/^(N|S|E|W|NE|NW|SE|SW|North|South|East|West|Northeast|Northwest|Southeast|Southwest)\.?\s+(.+)/i);
                    if (prefixMatch) {
                        parsed.prefix = prefixMatch[1];
                        remainder = prefixMatch[2];
                    }
                    const typePattern = /\b(st|street|ave|avenue|blvd|boulevard|dr|drive|rd|road|ln|lane|ct|court|cir|circle|trl|trail|way|pl|place|pkwy|parkway|hwy|highway|ter|terrace)\.?\s*$/i;
                    const typeMatch = remainder.match(typePattern);
                    if (typeMatch) {
                        parsed.type = typeMatch[1];
                        parsed.street = remainder.substring(0, remainder.lastIndexOf(typeMatch[0])).trim();
                    } else {
                        const typeSuffixPattern = /\b(st|street|ave|avenue|blvd|boulevard|dr|drive|rd|road|ln|lane|ct|court|cir|circle|trl|trail|way|pl|place|pkwy|parkway|hwy|highway|ter|terrace)\.?\s+(N|S|E|W|NE|NW|SE|SW)\s*$/i;
                        const typeSuffixMatch = remainder.match(typeSuffixPattern);
                        if (typeSuffixMatch) {
                            parsed.type = typeSuffixMatch[1];
                            parsed.suffix = typeSuffixMatch[2];
                            parsed.street = remainder.substring(0, remainder.lastIndexOf(typeSuffixMatch[0])).trim();
                        } else {
                            parsed.street = remainder;
                        }
                    }
                }
            };
            if (parts.length >= 2) {
                const lastPart = parts[parts.length - 1];
                const stateZipMatch = lastPart.match(/^\s*([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)\s*$/);
                if (stateZipMatch) {
                    parsed.state = stateZipMatch[1];
                    parsed.zip = stateZipMatch[2];
                    if (parts.length >= 3) parsed.city = parts[parts.length - 2];
                } else {
                    const combinedMatch = lastPart.match(/^(.+?)\s+([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)$/);
                    if (combinedMatch) {
                        parsed.city = combinedMatch[1];
                        parsed.state = combinedMatch[2];
                        parsed.zip = combinedMatch[3];
                    } else {
                        const stateOnly = lastPart.match(/^\s*([A-Za-z]{2})\s*$/);
                        if (stateOnly && parts.length >= 3) {
                            parsed.state = stateOnly[1];
                            parsed.city = parts[parts.length - 2];
                        } else if (parts.length >= 2 && !/\d/.test(lastPart)) {
                            parsed.city = lastPart;
                        }
                    }
                }
                parseStreetPart(parts[0]);
            } else {
                let remainder = cleaned;
                const szMatch = remainder.match(/\s+([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)\s*$/);
                if (szMatch) {
                    parsed.state = szMatch[1];
                    parsed.zip = szMatch[2];
                    remainder = remainder.substring(0, szMatch.index).trim();
                }
                const streetTypeInLine = /\b(st|street|ave|avenue|blvd|boulevard|dr|drive|rd|road|ln|lane|ct|court|cir|circle|trl|trail|way|pl|place|pkwy|parkway|hwy|highway|ter|terrace)\.?\s+/i;
                const stMatch = remainder.match(streetTypeInLine);
                if (stMatch) {
                    const afterType = remainder.substring(stMatch.index + stMatch[0].length).trim();
                    if (afterType && !/^\d/.test(afterType)) {
                        parsed.city = afterType;
                        parseStreetPart(remainder.substring(0, stMatch.index + stMatch[0].length).trim());
                    } else {
                        parseStreetPart(remainder);
                    }
                } else {
                    parseStreetPart(remainder);
                }
            }
            if (!parsed.sec_unit_num) {
                const unit = this.extractUnit(cleaned);
                if (unit) parsed.sec_unit_num = unit;
            }
            parsed._original = addressStr;
            parsed._cleaned = cleaned;
            return parsed;
        },
        createComparisonKey(parsed) {
            const parts = [];
            if (parsed.number) parts.push(parsed.number.toLowerCase());
            if (parsed.street) parts.push(this.normalizeStreet(parsed.street));
            return parts.join('|');
        },
        calculateCompleteness(parsed, originalStr) {
            let score = 0;
            if (parsed.number) score += 10;
            if (parsed.street) score += 10;
            if (parsed.type) score += 5;
            if (parsed.city) score += 10;
            if (parsed.state) score += 10;
            if (parsed.zip) score += 10;
            if (parsed.sec_unit_num || parsed.sec_unit_type) {
                score += 15;
            } else if (this.hasUnitInfo(originalStr)) {
                score += 15;
            }
            if (parsed.prefix) score += 3;
            if (parsed.suffix) score += 3;
            if (this.hasCountry(originalStr)) score += 5;
            if (originalStr && /with\s+geo\s+location/i.test(originalStr)) score += 20;
            if (this.hasDuplicateComponents(originalStr)) score -= 100;
            if (originalStr && !parsed.number) {
                if (/\s\d{4,5}\s*,/.test(originalStr)) score -= 20;
            }
            return score;
        },
        compareAddresses(leftAddr, rightAddr) {
            const result = { areSame: false, winner: 'tie', reason: '', leftScore: 0, rightScore: 0 };
            const leftHasDupes = this.hasDuplicateComponents(leftAddr);
            const rightHasDupes = this.hasDuplicateComponents(rightAddr);
            if (leftHasDupes && rightHasDupes) {
                result.winner = 'neither';
                result.reason = 'Both have duplicates';
                return result;
            }
            if (leftHasDupes) { result.winner = 'right'; result.reason = 'Left has duplicates'; result.areSame = false; return result; }
            if (rightHasDupes) { result.winner = 'left'; result.reason = 'Right has duplicates'; result.areSame = false; return result; }
            const leftParsed = this.parseAddress(leftAddr);
            const rightParsed = this.parseAddress(rightAddr);
            const leftKey = this.createComparisonKey(leftParsed);
            const rightKey = this.createComparisonKey(rightParsed);
            result.areSame = leftKey === rightKey && leftKey.length > 0;
            if (!result.areSame) {
                const extractNumberAndStreet = (addr) => {
                    let s = this.cleanAddress(addr);
                    s = this.normalizeStreet(s);
                    const m = s.match(/^(\d+[a-z]?)\s+(.+?)(?:\s*,|\s+\d{5}|\s+[a-z]{2}\s+\d{5}|$)/i);
                    if (!m) return '';
                    return (m[1] + ' ' + m[2]).replace(/[^a-z0-9]/g, '');
                };
                const leftNorm = extractNumberAndStreet(leftAddr);
                const rightNorm = extractNumberAndStreet(rightAddr);
                if (leftNorm && rightNorm && leftNorm === rightNorm && leftNorm.length > 3) result.areSame = true;
            }
            result.leftScore = this.calculateCompleteness(leftParsed, leftAddr);
            result.rightScore = this.calculateCompleteness(rightParsed, rightAddr);
            if (result.areSame) {
                if (result.leftScore > result.rightScore) {
                    result.winner = 'left';
                    result.reason = `Same address, left more complete (${result.leftScore} vs ${result.rightScore})`;
                } else if (result.rightScore > result.leftScore) {
                    result.winner = 'right';
                    result.reason = `Same address, right more complete (${result.rightScore} vs ${result.leftScore})`;
                } else {
                    result.winner = 'tie';
                    result.reason = 'Same address, equal completeness - no pick';
                }
            } else {
                result.winner = 'tie';
                result.reason = 'Different addresses - no pick';
            }
            return result;
        }
    };

    // =========================================================
    // DOM ADAPTER — translates the new .diff-row structure into the same
    // shape the resolution logic below expects (label/left-text/right-text/
    // select-a-side), so the pattern-matching rules can stay close to the
    // classic script instead of being rewritten from scratch.
    // =========================================================
    function getDiffForm() {
        return document.querySelector('elm-duplicate-field-diff-form');
    }
    function isDedupReviewPage() {
        return !!getDiffForm();
    }
    function getDiffRows() {
        const form = getDiffForm();
        if (!form) return [];
        const labelCounts = {};
        return Array.from(form.querySelectorAll('.diff-row')).map(row => {
            // Element451 now wraps each value in <div class="diff-value"> next to a copy button, so the value buttons are
            // found anywhere in the row (left first, right second), which works for the older direct-child layout too.
            const buttons = row.querySelectorAll('.diff-value-button');
            const titleEl = row.querySelector(':scope > .diff-title');
            const label = titleEl ? titleEl.textContent.trim() : '';
            const leftBtn = buttons[0] || null;
            const rightBtn = buttons[1] || null;
            const leftText = leftBtn ? leftBtn.textContent.trim() : '';
            const rightText = rightBtn ? rightBtn.textContent.trim() : '';
            const norm = (t) => t.toLowerCase().replace(/\s+/g, ' ').trim();
            // Which side Element451 itself has selected. Bolt AI marks its default
            // pick on the "Keep Contact A/B" arrow buttons (and a user overrides it by
            // clicking an arrow), so the arrows are the primary signal; the value
            // buttons' aria-checked/diff-option-selected are only a fallback.
            const isSel = (b) => !!b && (b.getAttribute('aria-checked') === 'true' || b.classList.contains('diff-option-selected'));
            const arrowA = row.querySelector(':scope > .diff-actions > .diff-action-button[title="Keep Contact A"]');
            const arrowB = row.querySelector(':scope > .diff-actions > .diff-action-button[title="Keep Contact B"]');
            const nativeSide = (isSel(arrowA) && !isSel(arrowB)) ? 'left'
                : (isSel(arrowB) && !isSel(arrowA)) ? 'right'
                : isSel(leftBtn) ? 'left' : isSel(rightBtn) ? 'right' : null;
            // Any other selected radio in the row (the middle button between the arrows, e.g. a
            // "keep both" / swap option) is a Bolt choice too: not left, not right, but not blank.
            const otherSelected = Array.from(row.querySelectorAll(':scope > .diff-actions > button')).some(b =>
                b !== arrowA && b !== arrowB && (b.getAttribute('aria-checked') === 'true' || (b.classList.contains('diff-option-selected') && !b.classList.contains('bolt-button-disabled'))));
            // Stable identity for this row within the current pair (survives
            // Element451 re-rendering the DOM node): field label + nth occurrence + both values.
            const occ = labelCounts[label] = (labelCounts[label] || 0) + 1;
            return {
                element: row,
                key: `${label}#${occ}|${norm(leftText)}|${norm(rightText)}`,
                label,
                nativeSide,
                otherSelected: !nativeSide && otherSelected,
                // Element451 doesn't flag conflicting rows (it just hides matching
                // ones), so we detect them ourselves: the two sides differ.
                // Case counts: "jesse" vs "Jesse" is a real conflict (the name-case rule needs it), so the
                // comparison collapses whitespace only; norm() above also lowercases, for the row key.
                isConflict: leftText.replace(/\s+/g, ' ') !== rightText.replace(/\s+/g, ' '),
                textContent: `${label} ${leftText} ${rightText}`,
                values: [{ textContent: leftText }, { textContent: rightText }],
                leftSelected: !!(leftBtn && leftBtn.classList.contains('diff-option-selected')),
                rightSelected: !!(rightBtn && rightBtn.classList.contains('diff-option-selected')),
                selectSide(side, viaValue) {
                    const arrow = side === 'left' ? arrowA : arrowB;
                    const value = side === 'left' ? leftBtn : rightBtn;
                    if (isSel(arrow) || (!arrow && isSel(value))) return; // already selected
                    // Retry path: the value button is the row's real radio control (role=radio).
                    if (viaValue && value) { value.click(); return; }
                    // The arrows are the real control; fall back to the value button
                    // if clicking the arrow didn't register.
                    if (arrow) {
                        arrow.click();
                        if (value) setTimeout(() => { if (!isSel(value) && !isSel(arrow)) value.click(); }, 80);
                    } else if (value) {
                        value.click();
                    }
                }
            };
        });
    }
    // Convenience: rows whose label matches (case-insensitive substring)
    function getDiffRowsByLabel(labelSubstr) {
        const needle = labelSubstr.toLowerCase();
        return getDiffRows().filter(r => r.label.toLowerCase().includes(needle));
    }
    // Element451 may reuse the same .diff-row elements when moving to the next
    // pair, which would leave our per-row state (Bolt's pick, our pick, resolved
    // flags, colors) attached to a row that now shows different data. Tag each
    // row with the pair it was computed for and wipe anything stale.
    const ROW_STATE_KEYS = ['elm2AiSide', 'elm2AiSeen', 'elm2ScriptSide', 'elm2AutoResolved', 'elm2DualPersonal', 'elm2DualResolved', 'elm2AddressResolved', 'elm2NeedsReview'];
    // Bolt's original picks and our own picks, remembered in the script (not just
    // on the DOM nodes) for the current pair, so they survive Element451
    // re-rendering a row after the user or our script has changed the selection.
    // Entry: { ai: 'left'|'right', script: 'left'|'right', acted: bool }.
    const rowMemory = new Map();
    let memoryPairKey = '';
    function rememberRow(key, patch) {
        rowMemory.set(key, Object.assign(rowMemory.get(key) || {}, patch));
    }
    function resetStaleRows() {
        const pairKey = getPairKey();
        if (!pairKey) return;
        if (memoryPairKey !== pairKey) { rowMemory.clear(); memoryPairKey = pairKey; }
        getDiffRows().forEach(row => {
            const el = row.element;
            if (el.dataset.elm2Pair !== pairKey) {
                ROW_STATE_KEYS.forEach(k => delete el.dataset[k]);
                el.classList.remove('elm2-blocked-row');
                el.removeAttribute('title');
                el.querySelectorAll('.diff-value-button').forEach(b => b.classList.remove('elm2-agree-pick', 'elm2-pick-bolt', 'elm2-pick-ours'));
                el.dataset.elm2Pair = pairKey;
            }
            const m = rowMemory.get(row.key);
            if (m) {
                if (m.ai) el.dataset.elm2AiSide = m.ai;
                if (m.script) el.dataset.elm2ScriptSide = m.script;
                if (m.rule) el.dataset.elm2Rule = m.rule;
                if (m.acted) el.dataset.elm2AiSeen = '1';
            }
        });
    }
    // Element451's default blue outline color, read from one of its own
    // outlined accent buttons (e.g. "Save for later") so our Bolt-side styling
    // matches it exactly instead of relying on a guessed hex value.
    function syncBoltBlue() {
        const ref = document.querySelector('bolt-stackable-sidebar-header-actions button.bolt-button-outlined.bolt-button-color-accent');
        if (!ref) return;
        const c = getComputedStyle(ref).borderTopColor;
        if (!c || c === 'rgba(0, 0, 0, 0)' || c === 'transparent' || c === syncBoltBlue.last) return;
        syncBoltBlue.last = c; // written only when it changes (this runs on every tick)
        document.documentElement.style.setProperty('--elm2-bolt-blue', c);
    }
    // =========================================================
    // LIST PAGER: a "Page" box + Go, next to the paginator's range label
    // (the classic script had the same, driven by URL parameters; this UI keeps paging state in
    // Angular, so it drives the paginator itself).
    // Page jumps: (1) set the paginator component's pageIndex and emit its page event, found via the
    // element's __ngContext__ (Angular's debug API isn't exposed in production); if that component
    // can't be found, (2) click First page / Next page repeatedly, waiting for the range label.
    // (Rows per page can't be changed from outside: Element's paginator component isn't reachable.)
    // =========================================================
    const PAGER_RANGE = /(\d[\d,]*)\s*[\u2013\u2014-]\s*(\d[\d,]*)\s+of\s+(\d[\d,]*)/i;
    // The MatPaginator instance is not exposed by Angular in production builds. It is reachable
    // through the DOM's __ngContext__ (an Angular "LView" array that holds the directive
    // instances of the view the element was created in): search this element's context and its
    // ancestors', also one level into any component instance found there (e.g. a parent component
    // holding the paginator as a ViewChild).
    const isPaginatorLike = (o) => !!o && typeof o === 'object' && !(o instanceof Node) &&
        typeof o.nextPage === 'function' && typeof o._emitPageEvent === 'function' && 'pageIndex' in o;
    function getPaginatorInstance(pag) {
        if (!pag) return null;
        if (pag.__elm2Paginator && isPaginatorLike(pag.__elm2Paginator)) return pag.__elm2Paginator;
        let el = pag;
        for (let depth = 0; el && depth < 10; depth++, el = el.parentElement) {
            let ctx = el.__ngContext__;
            if (ctx && !Array.isArray(ctx) && Array.isArray(ctx.lView)) ctx = ctx.lView;
            if (!Array.isArray(ctx)) continue;
            const items = ctx.length > 3000 ? ctx.slice(0, 3000) : ctx;
            for (const o of items) {
                if (isPaginatorLike(o)) { pag.__elm2Paginator = o; return o; }
            }
            for (const o of items) {
                if (!o || typeof o !== 'object' || o instanceof Node || Array.isArray(o)) continue;
                let keys;
                try { keys = Object.keys(o); } catch (e) { continue; }
                for (const k of keys.slice(0, 80)) {
                    let v; try { v = o[k]; } catch (e) { continue; }
                    if (isPaginatorLike(v)) { pag.__elm2Paginator = v; return v; }
                }
            }
        }
        return null;
    }
    const rangeLabelText = (pag) => ((pag.querySelector('.mat-mdc-paginator-range-label') || {}).textContent || '').trim();
    function readPagerState(pag) {
        const m = rangeLabelText(pag).replace(/\u00a0/g, ' ').match(PAGER_RANGE);
        if (!m) return null;
        const num = (t) => parseInt(t.replace(/,/g, ''), 10);
        const start = num(m[1]), end = num(m[2]), total = num(m[3]);
        const inst = getPaginatorInstance(pag);
        const size = (inst && inst.pageSize) || Math.max(1, end - start + 1);
        return { start, end, total, size, index: Math.floor((start - 1) / size), pages: Math.max(1, Math.ceil(total / size)) };
    }
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    async function waitForRangeChange(pag, before, ms) {
        const t0 = Date.now();
        while (Date.now() - t0 < ms) { if (rangeLabelText(pag) !== before) return true; await sleep(100); }
        return false;
    }
    async function pagerGoToPage(pag, page) {
        const st = readPagerState(pag);
        if (!st) return;
        const target = Math.max(0, Math.min(st.pages - 1, page - 1));
        if (target === st.index) return;
        const inst = getPaginatorInstance(pag);
        if (inst) {
            // This reaches into Angular's own paginator object, which Element451 can change at any release: if it refuses,
            // the page is put back as it was and the real buttons are clicked instead (below).
            const prev = inst.pageIndex;
            try {
                inst.pageIndex = target;
                inst._emitPageEvent(prev);
                console.log('[elm2] page jump: direct (paginator component found)');
                return;
            } catch (e) {
                try { inst.pageIndex = prev; } catch (e2) { /* ignore */ }
                pag.__elm2Paginator = null;
                console.log('[elm2] page jump: the paginator component refused (' + (e && e.message || e) + '), clicking instead');
            }
        }
        console.log('[elm2] page jump: clicking First / Next (paginator component not found)');
        // Fallback: walk with the real buttons.
        const btn = (name) => pag.querySelector('button[aria-label="' + name + '"]:not([disabled]):not([aria-disabled="true"])');
        let cur = st.index;
        const click = async (b) => { const before = rangeLabelText(pag); b.click(); return waitForRangeChange(pag, before, 4000); };
        if (target === 0) { const b = btn('First page'); if (b) await click(b); return; }
        if (target < cur) { const b = btn('First page'); if (!b || !(await click(b))) return; cur = 0; }
        showMergeNotice('Going to page ' + (target + 1) + '…');
        while (cur < target) { const b = btn('Next page'); if (!b || !(await click(b))) break; cur++; }
    }
    function injectPagerInto(pag) {
        const label = pag.querySelector('.mat-mdc-paginator-range-label');
        if (!label) return;
        let box = pag.querySelector('.elm2-pager');
        if (!box) {
            // Page: [n] of N + Go, just before the range label. (Rows per page can't be changed
            // from outside the page, so Element's own "Rows per page: 50" text is left alone.)
            box = document.createElement('div');
            box.className = 'elm2-pager';
            box.innerHTML = '<label>Page <input type="number" min="1" class="elm2-pager-input elm2-pager-page" aria-label="Page"></label>' +
                '<span class="elm2-pager-total"></span><button type="button" class="elm2-pager-go">Go</button>';
            label.parentElement.insertBefore(box, label);
            const pageEl = box.querySelector('.elm2-pager-page');
            // 0 or a negative number goes to page 1 (pagerGoToPage also caps a too-large number at the last page)
            const go = () => { const n = parseInt(pageEl.value, 10); if (isNaN(n)) return; if (n < 1) pageEl.value = '1'; pagerGoToPage(pag, Math.max(1, n)); };
            box.querySelector('.elm2-pager-go').addEventListener('click', go);
            box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        }
        const st = readPagerState(pag);
        if (!st) return;
        const pageEl = box.querySelector('.elm2-pager-page');
        if (document.activeElement !== pageEl) pageEl.value = String(st.index + 1);
        pageEl.max = String(st.pages);
        box.querySelector('.elm2-pager-total').textContent = 'of ' + st.pages;
    }
    function injectPager() { document.querySelectorAll('mat-paginator').forEach(injectPagerInto); }

    // =========================================================
    // HISTORY SEARCH: find a merged profile by paging the history API
    // The history page lists 50 merges a page; this searches every page for a name, email or
    // Spark ID. It replays the page's own request to .../duplicates/history (same URL, same
    // headers incl. the auth token, captured from the page's last call) with the page number
    // moved on one step at a time, scanning each page's records until one matches every word
    // typed. A hit can be jumped to with the page's own paginator, and its row is highlighted.
    // =========================================================
    const HIST_URL = /\/duplicates\/history(\?|$)/;
    const HIST_MAX_PAGES = 600, HIST_DELAY_MS = 200;
    let histReq = null;      // { url, headers } of the page's last history call
    let histBusy = false;    // true while our own request is in flight (it must not overwrite histReq)
    let histRun = 0;
    let histMode = null;     // how "offset" counts: 'index0' (page 0,1,2…), 'index1' (1,2,3…), 'item' (0,50,100…)
    function noteHistoryRequest(url, headers) {
        if (histBusy || !url || !HIST_URL.test(url)) return;
        try { histReq = { url: new URL(url, window.location.href).href, headers: headers || {} }; histMode = null; } catch (e) { /* bad URL */ }
    }
    function headersToObject(h) {
        const out = {};
        try {
            if (!h) return out;
            if (Array.isArray(h)) h.forEach(([k, v]) => { out[k] = v; });
            else if (typeof h.forEach === 'function') h.forEach((v, k) => { out[k] = v; });
            else Object.keys(h).forEach(k => { out[k] = h[k]; });
        } catch (e) { /* ignore */ }
        return out;
    }
    (function wrapHistoryRequests() {
        const open = XMLHttpRequest.prototype.open, setHeader = XMLHttpRequest.prototype.setRequestHeader, send = XMLHttpRequest.prototype.send;
        // Only the history call's headers are kept (they carry the sign-in token, which stays in this page's memory and is only
        // ever sent back to that same address); every other request passes through untouched. Nothing here may get in the
        // page's way, so our own bookkeeping can never make a request fail.
        XMLHttpRequest.prototype.open = function (m, url) {
            try { this._elm2Url = String(url); this._elm2Headers = HIST_URL.test(this._elm2Url) ? {} : null; } catch (e) { this._elm2Headers = null; }
            return open.apply(this, arguments);
        };
        XMLHttpRequest.prototype.setRequestHeader = function (k, v) { if (this._elm2Headers) this._elm2Headers[k] = v; return setHeader.apply(this, arguments); };
        XMLHttpRequest.prototype.send = function () {
            try { if (this._elm2Headers) noteHistoryRequest(this._elm2Url, this._elm2Headers); } catch (e) { /* ignore */ }
            return send.apply(this, arguments);
        };
        const nativeFetch = window.fetch;
        window.fetch = function (input, init) {
            try {
                const url = typeof input === 'string' ? input : input instanceof URL ? input.href : (input && input.url) || '';
                if (HIST_URL.test(url)) noteHistoryRequest(url, headersToObject((init && init.headers) || (input && input.headers)));
            } catch (e) { /* ignore */ }
            return nativeFetch.apply(this, arguments);
        };
    })();
    async function histFetchPage(limit, offset) {
        const u = new URL(histReq.url);
        u.searchParams.set('limit', String(limit));
        u.searchParams.set('offset', String(offset));
        histBusy = true;
        let res;
        try { res = await fetch(u.href, { headers: histReq.headers, credentials: 'include' }); } finally { histBusy = false; }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        const rows = data.data || data.items || data.results || (Array.isArray(data) ? data : []);
        return { rows, total: Number(data.total != null ? data.total : data.count) || 0 };
    }
    // Works out what "offset" counts by asking for offsets 0 and 1 and comparing.
    async function histDetectMode(limit) {
        let a = null;
        try { a = (await histFetchPage(limit, 0)).rows; } catch (e) { return 'index1'; } // 0 refused: pages start at 1
        const b = (await histFetchPage(limit, 1)).rows;
        const j = (r) => JSON.stringify(r);
        if (!a.length && b.length) return 'index1';
        if (a.length > 1 && b.length && j(b[0]) === j(a[1])) return 'item';
        if (a.length && b.length && j(b[0]) === j(a[0])) return 'index1'; // 0 and 1 both give the first page
        return 'index0';
    }
    function histOffset(mode, page, limit) { return mode === 'item' ? (page - 1) * limit : mode === 'index1' ? page : page - 1; }
    // Word-based partial matching over every value of the record (names, emails, reviewer, method,
    // summary, IDs, dates...); field names are not searched. Each typed word must be the start of a
    // word in the record ("lov" finds Lovelace, "ovel" does not), in any order. A word with an @, a
    // digit or punctuation (an email, ID or date such as 2026-10-20) is matched inside the whole value
    // instead. One word matches anywhere ("Last" or "First" finds First Last); two words must both
    // match ("Last First" finds First Last); with three or more words one may be missing
    // ("First Middle Last" finds First Last).
    // Who did the merge must not match: fields that name the reviewer are skipped (by key name), as is any value
    // equal to a reviewer name shown in the table's "who" column (collected from the page as it is browsed).
    // (Not a plain "user" key: in Element451's API the contacts themselves are "users".)
    const HIST_SKIP_KEYS = /^(actor|who|reviewer|performer|initiator|author|operator|creator)(_?(id|name|email))?$|(^|_)(by|merged_?by|created_?by|performed_?by|updated_?by|reviewed_?by)$|^(ai_analysis|feedback)$/i;
    // Capitals and accents are ignored on both sides: "jose" finds José and "hernandez" finds Hernández (otherwise the accented
    // letter split a name into pieces, so "jose" found nothing and "ndez" found Hernández).
    const histFold = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const histReviewers = new Set();
    function noteHistReviewers() {
        document.querySelectorAll('.bolt-table-rows-wrap .cdk-column-who .user-name').forEach(el => {
            const n = histFold(el.textContent.trim());
            if (n) histReviewers.add(n);
        });
    }
    function histIndex(rec) {
        const values = [], tokens = [];
        (function walk(o) {
            if (o === null || o === undefined) return;
            if (typeof o === 'string' || typeof o === 'number') {
                const v = histFold(o);
                if (histReviewers.has(v.trim())) return; // the reviewer's name
                values.push(v);
                v.split(/[^a-z0-9]+/).forEach(t => { if (t) tokens.push(t); });
            } else if (typeof o === 'object') {
                Object.keys(o).forEach(k => { if (!HIST_SKIP_KEYS.test(k)) walk(o[k]); });
            }
        })(rec);
        return { values, tokens };
    }
    const histWordHits = (idx, w) => /^[a-z]+$/.test(w) ? idx.tokens.some(t => t.startsWith(w)) : idx.values.some(v => v.includes(w));
    function histMatches(rec, words) {
        const idx = histIndex(rec);
        const hit = words.filter(w => histWordHits(idx, w)).length;
        return hit >= (words.length >= 3 ? words.length - 1 : words.length);
    }
    // The highlight is a box drawn over the row rather than an outline on it: the row element itself does
    // not match what is visible (the text starts at its very edge and the actions column sits past it), so an
    // outline never lines up. The box is fixed to the page (nothing can clip it), is sized from the row's
    // contents with some air around them, has rounded corners, and follows the row while the page scrolls.
    let hitRow = null;
    function histPlaceHit() {
        const row = hitRow;
        let box = document.querySelector('.elm2-hit-box');
        if (!row || !row.isConnected) { if (box) box.remove(); return; }
        if (!box) { box = document.createElement('div'); box.className = 'elm2-hit-box'; document.body.appendChild(box); }
        const r = row.getBoundingClientRect();
        let left = r.left, right = r.right;
        row.querySelectorAll('*').forEach(el => {
            const c = el.getBoundingClientRect();
            if (!c.width || !c.height) return;
            left = Math.min(left, c.left); right = Math.max(right, c.right);
        });
        left = Math.max(left - 12, 4); right = Math.min(right + 12, window.innerWidth - 4);
        box.style.left = left + 'px'; box.style.width = Math.max(0, right - left) + 'px';
        box.style.top = (r.top + 2) + 'px'; box.style.height = Math.max(0, r.height - 4) + 'px';
    }
    function histMarkHit(row) {
        hitRow = row;
        row.classList.add('elm2-search-hit');
        histPlaceHit();
    }
    let hitFrame = 0;
    const histFollowHit = () => { if (hitRow && !hitFrame) hitFrame = requestAnimationFrame(() => { hitFrame = 0; histPlaceHit(); }); };
    window.addEventListener('scroll', histFollowHit, true);
    window.addEventListener('resize', histFollowHit);
    function histClearHits() {
        hitRow = null;
        document.querySelectorAll('.elm2-search-hit').forEach(r => r.classList.remove('elm2-search-hit'));
        document.querySelectorAll('.elm2-hit-box').forEach(b => b.remove());
    }
    // The table's page size, when it is known for sure: the paginator's own setting, or the length of a page that is not the last one
    // (the last page is short). Remembered, so it is still known once the table is on its last page.
    let histTableSize = 0;
    function histKnownTableSize(pag) {
        const st = pag && readPagerState(pag);
        if (!st) return 0;
        const inst = getPaginatorInstance(pag);
        if (inst && inst.pageSize) histTableSize = inst.pageSize;
        else if (st.end < st.total) histTableSize = st.end - st.start + 1;
        return histTableSize;
    }
    // The History table's own columns that hold the profiles (not who did it, when, or how): what a search word should be found in.
    const HIST_ROW_SKIP = '.cdk-column-who, .cdk-column-when, .cdk-column-action, .cdk-column-method, .cdk-column-actions';
    function histRowQualifies(row, words) {
        const text = Array.from(row.children).filter(c => !c.matches(HIST_ROW_SKIP)).map(c => c.textContent).join(' ');
        return histMatches(text, words);
    }
    // Goes to the match: page and row are where it sits in the pages the search read from the API (limit records each); the table can
    // show another number of records a page (the "items per page" setting), so the record's place is worked out from its position in
    // the whole list. The row found is checked against the words searched for, and if it does not hold them a row on the page that does is used.
    async function histGoTo(page, rowIndex, limit) {
        const pag = document.querySelector('mat-paginator');
        histClearHits();
        let target = { page, row: rowIndex };
        const size = histKnownTableSize(pag);
        if (size && limit && size !== limit) {
            const at = (page - 1) * limit + rowIndex; // the record's place in the whole list
            target = { page: Math.floor(at / size) + 1, row: at % size };
        }
        const st = pag && readPagerState(pag);
        if (st && st.index !== Math.max(0, Math.min(st.pages - 1, target.page - 1))) { // not on that page yet: go there and wait for it to load
            const before = rangeLabelText(pag);
            await pagerGoToPage(pag, target.page);
            await waitForRangeChange(pag, before, 3000);
            await sleep(500);
        }
        const rows = Array.from(document.querySelectorAll('.bolt-table-rows-wrap bolt-row.cdk-row'));
        let row = rows[target.row];
        const words = hs && hs.words;
        if (words && rows.length && !(row && histRowQualifies(row, words))) {
            const holds = rows.map((r, i) => [r, i]).filter(([r]) => histRowQualifies(r, words));
            if (holds.length) row = holds.sort((a, b) => Math.abs(a[1] - target.row) - Math.abs(b[1] - target.row))[0][0];
        }
        if (row) { histMarkHit(row); row.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }
    // The scan state of the current search. The first match is jumped to straight away; the scan then carries
    // on through the remaining pages in the background, so "Match 1 of 1" can grow to "Match 1 of 3". Matches found
    // so far are kept (h.matches; h.cursor is the one on screen) for Previous / Next match.
    let hs = null;
    function histButtons(h, ui) {
        ui.prev.disabled = !(h && h.cursor > 0);
        ui.next.disabled = !(h && h.cursor < h.matches.length - 1);
    }
    // The four states: still searching with or without matches ("Searching page 5 of 104…", plus " Match 1 of 1"),
    // finished with matches ("Match 1 of 3"), and finished with none ("No matches found in 104 pages").
    function histStatus(h, ui) {
        const match = h.matches.length ? 'Match ' + (h.cursor + 1) + ' of ' + h.matches.length : '';
        if (!h.end) ui.status.textContent = 'Searching page ' + h.page + (h.pagesKnown ? ' of ' + h.pages : '') + '…' + (match ? ' ' + match : '');
        else ui.status.textContent = match || 'No matches found in ' + h.pagesDone + ' page' + (h.pagesDone === 1 ? '' : 's');
    }
    function histShowMatch(h, ui) {
        const m = h.matches[h.cursor];
        histStatus(h, ui);
        histButtons(h, ui);
        histGoTo(m.page, m.row, h.limit);
    }
    function histNext(ui) {
        const h = hs;
        if (h && h.cursor < h.matches.length - 1) { h.cursor++; histShowMatch(h, ui); }
    }
    function histPrev(ui) {
        const h = hs;
        if (h && h.cursor > 0) { h.cursor--; histShowMatch(h, ui); }
    }
    async function histScan(ui) {
        const h = hs;
        if (!h) return;
        const run = h.run;
        try {
            while (run === histRun) {
                if (!h.rows || h.i >= h.rows.length) {
                    if (h.end || h.page >= h.pages) { h.end = true; break; }
                    h.page++;
                    histStatus(h, ui);
                    const { rows } = await histFetchPage(h.limit, histOffset(histMode, h.page, h.limit));
                    if (run !== histRun) return;
                    const key = rows.length ? JSON.stringify(rows[0]) : '';
                    if (!rows.length || key === h.prevKey) { h.end = true; break; } // empty or a repeat: past the last page
                    h.prevKey = key; h.rows = rows; h.i = 0; h.pagesDone = h.page;
                    if (h.page === 1) console.log('[elm2] history record sample (values masked):', JSON.stringify(rows[0], (k, v) => typeof v === 'string' ? scShape(v.length > 40 ? v.slice(0, 40) + '…' : v) : scShape(v)));
                    if (rows.length < h.limit) h.pages = h.page; // a short page is the last
                }
                while (h.i < h.rows.length) {
                    const rec = h.rows[h.i++];
                    h.scanned++;
                    if (!histMatches(rec, h.words)) continue;
                    h.matches.push({ page: h.page, row: h.i - 1 });
                    if (h.matches.length === 1) { h.cursor = 0; histShowMatch(h, ui); } // the first match: go to it
                    else { histStatus(h, ui); histButtons(h, ui); }                  // later ones just grow the count
                }
                if (h.rows.length && h.page >= h.pages) h.end = true;
                else await sleep(HIST_DELAY_MS);
            }
            if (run === histRun) histStatus(h, ui);
        } catch (e) {
            console.log('[elm2] history search failed:', e);
            h.end = true;
            if (run === histRun) ui.status.textContent = 'Search failed: ' + e.message;
        }
    }
    async function histSearch(query, ui) {
        const words = histFold(query).split(/\s+/).filter(Boolean);
        const run = ++histRun;
        histClearHits();
        noteHistReviewers();
        hs = null;
        ui.next.disabled = true; ui.prev.disabled = true;
        if (!words.length) { ui.status.textContent = 'Type a name, email or Spark ID.'; return; }
        if (!histReq) { ui.status.textContent = 'No history request captured yet. Go to another page of the list (or reload this one), then search.'; return; }
        const limit = Math.max(1, parseInt(new URL(histReq.url).searchParams.get('limit'), 10) || 50);
        const pag = document.querySelector('mat-paginator');
        const st = pag && readPagerState(pag);
        histKnownTableSize(pag);
        try { if (!histMode) histMode = await histDetectMode(limit); } catch (e) {
            if (run === histRun) ui.status.textContent = 'Search failed: ' + e.message;
            return;
        }
        if (run !== histRun) return;
        hs = { run, words, limit, page: 0, rows: null, i: 0, scanned: 0, found: 0, matches: [], cursor: -1, pagesDone: 0, prevKey: null, end: false,
               pages: st ? Math.min(HIST_MAX_PAGES, Math.max(1, Math.ceil(st.total / limit))) : HIST_MAX_PAGES, pagesKnown: !!st };
        histScan(ui);
    }
    function histClear(ui, input) {
        histRun++; hs = null;
        input.value = '';
        ui.status.textContent = '';
        ui.next.disabled = true; ui.prev.disabled = true; ui.clear.hidden = true;
        histClearHits();
    }
    // Goes in the header row just before the pager (where the review queue has its search icon). The
    // pager's own wrapper is not known, so after inserting, the bar is checked to sit on the pager's line
    // and moved up a level if it does not (up to 3 levels). Without a pager above the table it sits
    // above the table, full width.
    function placeHistorySearch(bar, table) {
        // Element's own slot for header actions: the second div of the table header, where the review
        // queue keeps its search and filter buttons. It is empty on the History page.
        const slot = document.querySelector('.bolt-table-top-bar .bolt-table-header-wrapper > div:last-child');
        if (slot && !slot.querySelector('bolt-table-header-actions')) {
            bar.classList.add('inline');
            slot.appendChild(bar);
            console.log('[elm2] history search placed in the table header actions slot');
            return;
        }
        const pags = Array.from(document.querySelectorAll('mat-paginator'));
        // the top paginator: the first one in the page that comes before the rows (the table element may
        // itself contain it, so the rows are the reference, not the table)
        const rows = table.querySelector('.bolt-table-rows-wrap') || table;
        const pag = pags.find(p => rows.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_PRECEDING);
        if (!pag) { table.parentElement.insertBefore(bar, table); return; }
        bar.classList.add('inline');
        let anchor = pag;
        for (let level = 0; level < 4 && anchor && anchor.parentElement; level++, anchor = anchor.parentElement) {
            anchor.parentElement.insertBefore(bar, anchor);
            const b = bar.getBoundingClientRect(), p = pag.getBoundingClientRect();
            if (b.height && p.height && Math.abs((b.top + b.height / 2) - (p.top + p.height / 2)) < 40) { console.log('[elm2] history search placed (level ' + level + ')'); return; }
        }
        bar.classList.remove('inline');
        table.parentElement.insertBefore(bar, table);
        console.log('[elm2] history search: pager line not found, placed above the table');
    }
    function injectHistorySearch() {
        const wrap = document.querySelector('.bolt-table-rows-wrap');
        if (!wrap || !wrap.querySelector('.history-action-chip')) return;
        if (document.querySelector('.elm2-hsearch')) return;
        const table = wrap.closest('bolt-table, [role="table"], table') || wrap;
        const bar = document.createElement('div');
        bar.className = 'elm2-hsearch';
        const SEARCH_ICON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M13.792 12.167h-.856l-.303-.293a7 7 0 0 0 1.7-4.582 7.041 7.041 0 1 0-7.041 7.041 7 7 0 0 0 4.582-1.7l.293.303v.856l5.416 5.406 1.615-1.615zm-6.5 0a4.87 4.87 0 0 1-4.875-4.875 4.87 4.87 0 0 1 4.875-4.875 4.87 4.87 0 0 1 4.875 4.875 4.87 4.87 0 0 1-4.875 4.875"/></svg>';
        bar.innerHTML = '<div class="elm2-hs-field"><button type="button" class="elm2-hs-toggle" aria-label="Search merged profiles" title="Search merged profiles">' + SEARCH_ICON + '</button>' +
            '<div class="elm2-hs-wrap"><input type="text" placeholder="Search merged profiles" aria-label="Search merged profiles" autocomplete="off">' +
            '<button type="button" class="elm2-hs-clear" aria-label="Clear search" title="Clear search" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button></div></div>' +
            '<div class="elm2-hs-actions"><button type="button" class="elm2-hs-prev" disabled>Previous match</button><button type="button" class="elm2-hs-next" disabled>Next match</button></div>' +
            '<div class="elm2-hs-status"></div>';
        placeHistorySearch(bar, table);
        const ui = { status: bar.querySelector('.elm2-hs-status'), prev: bar.querySelector('.elm2-hs-prev'), next: bar.querySelector('.elm2-hs-next'), clear: bar.querySelector('.elm2-hs-clear') };
        const input = bar.querySelector('input[type=text]');
        const setOpen = (open) => {
            bar.classList.toggle('open', open);
            if (open) setTimeout(() => input.focus(), 150);
            else histClear(ui, input);
        };
        bar.querySelector('.elm2-hs-toggle').addEventListener('click', () => setOpen(!bar.classList.contains('open')));
        // Clicking away from an empty search closes it (a search with text, or one in progress, stays open).
        const clickAway = (e) => {
            if (!bar.isConnected) { document.removeEventListener('mousedown', clickAway, true); return; }
            if (bar.classList.contains('open') && !bar.contains(e.target) && !input.value.trim() && !hs) setOpen(false);
        };
        document.addEventListener('mousedown', clickAway, true);
        ui.next.addEventListener('click', () => histNext(ui));
        ui.prev.addEventListener('click', () => histPrev(ui));
        ui.clear.addEventListener('click', () => { histClear(ui, input); input.focus(); });
        input.addEventListener('input', () => { ui.clear.hidden = !input.value && !hs; });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { ui.clear.hidden = false; histSearch(input.value, ui); }
            else if (e.key === 'Escape') setOpen(false);
        });
    }
    // Each filter section carries a title="..." attribute that pops a native tooltip on hover
    // anywhere inside it; the section already shows its title, so the attribute is removed.
    function stripFilterTooltips() {
        document.querySelectorAll('elm-review-queue-filters-sidebar [title]').forEach(el => {
            if (el.tagName === 'BOLT-STACKABLE-SIDEBAR-SECTION' || el.closest('bolt-stackable-sidebar-section')) el.removeAttribute('title');
        });
    }
    // The installed web app's title bar (and the browser toolbar on mobile) follows <meta name="theme-color">.
    // It is the header colour, darkened by whatever dim layers are open (a profile's sidebar backdrop, dialogs),
    // so the title bar dims together with the page. headerRgb is the header's own colour (syncHeaderColor).
    let headerRgb = null, themeFrames = 0, themeObserved = null;
    function updateThemeColor() {
        if (!headerRgb) return;
        let [r, g, b] = headerRgb;
        // Element's overlay backdrops (profile sidebar, dialogs), our settings pane's overlay, and any other
        // full-window dim layer (a class with "backdrop" or "scrim" in it that covers the window).
        document.querySelectorAll('.cdk-overlay-backdrop, #elm-settings-overlay, [class*="backdrop"], [class*="scrim"]').forEach(el => {
            const box = el.getBoundingClientRect();
            if (box.width < innerWidth * 0.9 || box.height < innerHeight * 0.9) return; // not a window-wide dim (e.g. our countdown scrim covers only the merge panel)
            const cs = getComputedStyle(el);
            const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
            if (!m) return;
            const [br, bg, bb, ba = 1] = m[1].split(',').map(parseFloat);
            const a = ba * (parseFloat(cs.opacity) || 0); // opacity follows the fade in / out
            if (!(a > 0)) return;
            r = r * (1 - a) + br * a; g = g * (1 - a) + bg * a; b = b * (1 - a) + bb * a;
        });
        const hex = '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
        let meta = document.querySelector('meta[name="theme-color"]');
        if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
        if (meta.content !== hex) meta.content = hex;
    }
    // Re-reads the colour for the next ~0.6 s of frames, so the title bar follows a backdrop's fade.
    function followBackdrops() {
        const running = themeFrames > 0;
        themeFrames = 36;
        if (running) return;
        const tick = () => { updateThemeColor(); if (--themeFrames > 0) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
    }
    function watchBackdrops() {
        const box = document.querySelector('.cdk-overlay-container');
        if (!box || box === themeObserved) return;
        themeObserved = box;
        new MutationObserver(followBackdrops).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    }
    function setThemeColor(r, g, b) {
        headerRgb = [r, g, b];
        watchBackdrops();
        updateThemeColor();
    }
    // Element451's orange header colour, read from the header bar itself, for our own UI accents.
    function syncHeaderColor() {
        let el = document.querySelector('.bolt-navigation-right');
        while (el && el !== document.documentElement) {
            const c = getComputedStyle(el).backgroundColor;
            const m = c.match(/rgba?\(([^)]+)\)/);
            if (m) {
                const [r, g, b, a = 1] = m[1].split(',').map(parseFloat);
                // opaque and not white/near-white/grey: that is the header colour
                if (a > 0.9 && Math.max(r, g, b) - Math.min(r, g, b) > 40) {
                    if (c !== syncHeaderColor.last) { syncHeaderColor.last = c; document.documentElement.style.setProperty('--elm2-header-color', c); }
                    setThemeColor(r, g, b);
                    return;
                }
            }
            el = el.parentElement;
        }
    }
    // Records the side Bolt had pre-selected before our script touched the
    // row, the first time each row is seen (idempotent — a no-op on rows
    // already stamped). Must run before runAutoResolution() so it captures
    // Bolt's actual default rather than our own prior click.
    function snapshotNativeSelections() {
        getDiffRows().forEach(row => {
            const d = row.element.dataset;
            if (d.elm2AiSide || d.elm2AiSeen) return; // already captured, or we've already acted on this row
            const ai = captureBoltPick(row);
            if (ai) { d.elm2AiSide = ai; rememberRow(row.key, { ai }); }
        });
    }
    // Bolt's original pick for a row, kept across visits. Element451 saves the selection on a pair, so
    // when you come back to it the screen shows whatever was selected last time (ours, or yours), not
    // Bolt's pick. The first time a row is seen its pick is stored (hashed, no names or emails kept);
    // later visits read it back instead of treating the saved selection as Bolt's.
    const BOLT_STORE_KEY = 'elm2_bolt_picks';
    function hashStr(str) {
        let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
        for (let i = 0; i < str.length; i++) {
            const ch = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
    }
    function boltStoreId(row) { return hashStr(getContactNames().join('|') + '||' + row.key); }
    // Parsed once and kept: it is asked for every undecided row on every tick. Another tab or window changing it (the
    // installed app, say) makes this one read it again.
    let boltStoreCache = null;
    function boltStoreRead() {
        if (boltStoreCache) return boltStoreCache;
        try { boltStoreCache = JSON.parse(lsGet(BOLT_STORE_KEY) || '{}'); } catch (e) { boltStoreCache = null; }
        if (!boltStoreCache || typeof boltStoreCache !== 'object' || Array.isArray(boltStoreCache)) boltStoreCache = {};
        return boltStoreCache;
    }
    window.addEventListener('storage', (e) => { if (!e.key || e.key === BOLT_STORE_KEY) boltStoreCache = null; });
    function captureBoltPick(row) {
        if (!row.isConflict) return row.nativeSide;
        const id = boltStoreId(row);
        const store = boltStoreRead();
        const saved = store[id];
        if (saved && (saved.s === 'l' || saved.s === 'r')) return saved.s === 'l' ? 'left' : 'right';
        if (!row.nativeSide) return null;
        store[id] = { s: row.nativeSide === 'left' ? 'l' : 'r', t: Date.now() };
        const ids = Object.keys(store);
        if (ids.length > 3000) ids.sort((x, y) => store[x].t - store[y].t).slice(0, ids.length - 2500).forEach(k => delete store[k]);
        try { lsSet(BOLT_STORE_KEY, JSON.stringify(store)); } catch (e) { /* storage unavailable */ }
        return row.nativeSide;
    }
    // Selects a side AND records it as our script's pick, so the AI-vs-script
    // comparison bar can show both and let a human bulk-switch between them.
    // Every resolution rule below should call this instead of row.selectSide()
    // directly.
    let currentRule = '';
    // pairInRange: the pair on screen is one whose rating is set to Stop or Merge, so our picks are applied (a pair set to Skip or Dismiss is left as it is).
    // autoApplyThisPair: in range AND "Use picks from" is Ours (so our picks get applied).
    let pairInRange = false;
    let autoApplyThisPair = false;
    // The action chosen for the pair on screen, by its rating (our rating, else Bolt's chip)
    const pairAction = () => actionFor(CFG.ACTIONS, getScoreChipLevel());
    // The three ratings do not all have the same action, so which one applies needs the pair's rating
    const ratingsDiffer = () => { const a = CFG.ACTIONS; return !(a.high === a.medium && a.medium === a.low); };
    function computeAutoApplyForPair() {
        const action = pairAction();
        pairInRange = action === 'stop' || action === 'merge';
        autoApplyThisPair = pairInRange && CFG.USE_PICKS === 'ours';
        return autoApplyThisPair;
    }
    function applyScriptPick(row, side) {
        const d = row.element.dataset;
        d.elm2Rule = currentRule;
        if (!d.elm2AiSide && !d.elm2AiSeen) {
            const ai = captureBoltPick(row);
            if (ai) { d.elm2AiSide = ai; rememberRow(row.key, { ai }); }
        }
        d.elm2AiSeen = '1'; // from here on, a selection on this row may be ours, not Bolt's
        d.elm2ScriptSide = side;
        rememberRow(row.key, { script: side, acted: true, rule: currentRule });
        // With Bolt's picks kept, ours only fills a row Bolt left unselected.
        const fillsGap = pairInRange && CFG.USE_PICKS === 'bolt' && !row.nativeSide;
        if (autoApplyThisPair || fillsGap) {
            row.selectSide(side);
            confirmPick(row.key, side, 0);
        }
    }
    // Angular can re-render a row (or Bolt can re-apply its default) right after our click, so the
    // click is checked against the live DOM and redone through the radio button, up to twice.
    function confirmPick(key, side, attempt) {
        setTimeout(() => {
            const fresh = getDiffRows().find(r => r.key === key);
            if (!fresh || fresh.nativeSide === side) return;
            if (attempt >= 2) { console.log('[elm2] pick did not stick after retries:', fresh.label, '->', side); return; }
            console.log('[elm2] pick did not stick, retrying via radio button:', fresh.label, '->', side);
            fresh.selectSide(side, true);
            confirmPick(key, side, attempt + 1);
        }, attempt === 0 ? 500 : 900);
    }
    function getContactCards() {
        const form = getDiffForm();
        if (!form) return [];
        return Array.from(form.querySelectorAll('.contact-card'));
    }
    function getContactNames() {
        return getContactCards().map(card => {
            const nameEl = card.querySelector('.contact-card-name');
            return nameEl ? nameEl.textContent.trim() : '';
        });
    }
    // The score chip of the pair on screen. The review queue list (behind the sidebar) has a chip on
    // every row, so a plain "first chip on the page" can belong to a different pair: look inside the
    // sidebar that holds the diff form first, then ignore chips that sit in the list's table rows. A chip in a list row is
    // never this pair's score, so when none is found the answer is "no chip" (not the first row's chip).
    const LIST_ROW = 'elm-review-queue-table, bolt-table, cdk-table, table, tr, bolt-row, [role="row"], [role="cell"]';
    function getScoreChips() {
        const all = Array.from(document.querySelectorAll('elm-deduplication-score-chip .bolt-chip, elm-deduplication-score-chip bolt-chip'));
        const form = getDiffForm();
        const scope = form && form.closest('elm-review-duplicates-sidebar, bolt-stackable-sidebar, bolt-stackable-sidebar-container');
        if (scope) {
            const inScope = all.filter(c => scope.contains(c));
            if (inScope.length) return inScope;
        }
        const outsideList = all.filter(c => !c.closest(LIST_ROW));
        return outsideList.length || form ? outsideList : all;
    }
    function chipLevel(chip) {
        const cls = chip.className && chip.className.toString ? chip.className.toString() : '';
        if (/score-chip-low/.test(cls)) return 'low';
        if (/score-chip-medium/.test(cls)) return 'medium';
        if (/score-chip-high/.test(cls)) return 'high';
        const text = chip.textContent.trim().toLowerCase();
        if (text.includes('low')) return 'low';
        if (text.includes('medium')) return 'medium';
        if (text.includes('high')) return 'high';
        return null;
    }
    // Bolt's score chip reads "Error" when its AI analysis failed (tooltip: "AI analysis merge guidance references an
    // unknown user id."). Our rating does not depend on Bolt, so the pair is still rated and handled like any other: the error
    // is one small negative input (boltError, -5) and there are just no Bolt picks to compare with.
    const scoreIsError = () => getScoreChips().some(c => !chipLevel(c) && /error/i.test(c.textContent));
    // Bolt's own chip (high / medium / low), still read as one input of our score and for the database's score column.
    function getBoltChipLevel() {
        const chips = getScoreChips();
        for (const chip of chips) { const lvl = chipLevel(chip); if (lvl) return lvl; }
        return null;
    }
    // The pair's rating: ours (high / medium / low) once Bolt's overview is
    // on screen to read the matching fields from, else Bolt's chip.
    function getScoreChipLevel() {
        const r = currentRating();
        return r ? r.res.level : getBoltChipLevel();
    }
    function getAnalysisSummaryText() {
        const el = document.querySelector('.analysis-summary');
        return el ? el.textContent.trim() : '';
    }
    function getQueuePosition() {
        const el = document.querySelector('.review-queue-position');
        if (!el) return null;
        const m = el.textContent.match(/(\d+)\s*\/\s*(\d+)/);
        if (!m) return null;
        return { current: parseInt(m[1], 10), total: parseInt(m[2], 10) };
    }
    function getSidebarActionButton(text) {
        const actions = document.querySelector('bolt-stackable-sidebar-header-actions');
        if (!actions) return null;
        return Array.from(actions.querySelectorAll('button')).find(
            b => b.textContent.trim().toLowerCase() === text.toLowerCase()
        ) || null;
    }
    // Merging is only ever clicked by startAutoMerge() ("When done" = Merge), after a countdown.
    // IMPORTANT: "Dismiss" is NOT the equivalent of the classic script's
    // auto-skip (which just moved to the next entry). In this UI it opens a
    // "Not a duplicate?" feedback dialog and, once confirmed, tells Bolt
    // these two contacts are different people — removing the pair from
    // the queue and training the matcher on that verdict (it can be undone
    // from Element's history, but not by this script). A
    // department/forbidden/appeal block says nothing about whether
    // the pair is actually a duplicate, so automation never clicks this for them.
    // Skipping a blocked entry must only ever move to the next pair via
    // clickNextDuplicate() below, leaving the pair untouched in the queue.
    // The one exception is two different School Ids (two students): see AUTO-DISMISS below, which is the only code allowed to click it.
    // Skips to the next pair, but first has the Database script (if installed) record this
    // one, retrying for up to 3s until it confirms, so a fast skip never loses an entry.
    let skipInFlightKey = '';
    // Every skip is announced with a short label ("Skip: Appeal") when outcome toasts are on.
    function skipToNext(reason, label) {
        autoRunActive = true; // a skip is the script's own doing, so a later pair that needs you ends this run
        if (label && toastsEnabled()) showMergeNotice('Skip: ' + label, true);
        const key = getPairKey();
        if (skipInFlightKey === key) return; // already skipping this pair
        skipInFlightKey = key;
        const startedAt = Date.now();
        let clicks = 0;
        // Next duplicate can be disabled for a moment while Element loads the following pair, so a
        // failed click is retried; a click that worked but hasn't moved on after 3s is retried too.
        const clickLoop = () => {
            if (getPairKey() !== key) { skipInFlightKey = ''; return; } // moved on
            if (clicks >= 10) {
                skipInFlightKey = '';
                console.warn('[elm2] Could not move to the next pair after', clicks, 'tries');
                if (!announceStop('there is no next pair to move to.')) showMergeNotice('Auto-skip stopped: there is no next pair to move to.');
                return;
            }
            const ok = clickNextDuplicate();
            clicks++;
            setTimeout(clickLoop, ok ? 3000 : 500);
        };
        // The pair's rating is worked out from Bolt's overview and saved by its Spark IDs, which is what gives its chip on the list.
        // The skip waits until the rating is really saved (at most 6 s: with no overview or no Spark IDs there is nothing to save).
        // Only asking for the rating was not enough: one worked out while the cover was still up was not saved, and the skip went on.
        let unsaved = '';
        const attempt = () => {
            if (getPairKey() !== key) { skipInFlightKey = ''; return; } // already moved on
            unsaved = saveRatingNow();
            if (unsaved && Date.now() - startedAt < 6000) { setTimeout(attempt, 300); return; }
            if (unsaved && !attempt.warned) { attempt.warned = true; console.log('[elm2] chips: skipping without saving a rating (' + unsaved + '): this pair\'s chip on the list stays Pending'); }
            const detail = recordPairNow();
            if (detail.handled && !detail.recorded && Date.now() - startedAt < 9000) { setTimeout(attempt, 250); return; }
            if (detail.handled && !detail.recorded) console.log('[elm2] dept chip: skipping without the pair in the database (' + (detail.reason || 'unknown') + '): its department chip on the list stays blank');
            const qp = getQueuePosition();
            console.log('[elm2] Skipping to next pair:', reason, qp ? '(was ' + qp.current + '/' + qp.total + ')' : '');
            clickLoop();
        };
        attempt();
    }
    function clickNextDuplicate() {
        const b = document.querySelector('.review-queue-nav [aria-label="Next duplicate"]:not([disabled])');
        if (b) { b.click(); return true; }
        return false;
    }
    // The review queue is a single URL (.../bolt/review-queue) that never changes per
    // profile, so a pair is identified by the Spark ID of each contact, read from
    // the "Spark Id: ..." row of the diff form. Returns { a, b } (either may be '').
    // Which contact's Spark ID the merge keeps: the side selected on the "Spark Id:" row ('left' = Contact A,
    // 'right' = Contact B), or null when that row has no selected side.
    function keptSparkSide() {
        for (const row of getDiffRows()) {
            if (sparkFrom(row.values[0].textContent, row.label) || sparkFrom(row.values[1].textContent, row.label)) return row.nativeSide || null;
        }
        return null;
    }
    // Which contact's first / last name the merge drops: 'a' (Contact A, left) or 'b' when the other side is
    // selected on that name row and the two names really differ (not just in case, and not "-").
    function lostNameSides() {
        const out = { first: '', last: '' };
        const lost = (re) => {
            const row = getDiffRows().find(r => re.test(r.label || ''));
            if (!row || !row.nativeSide) return '';
            const l = row.values[0].textContent.trim().toLowerCase(), r = row.values[1].textContent.trim().toLowerCase();
            if (l === r || isBlankValue(l) || isBlankValue(r)) return '';
            return row.nativeSide === 'left' ? 'b' : 'a';
        };
        out.first = lost(/\bfirst\s*name\b/i);
        out.last = lost(/\b(last\s*name|surname|family\s*name)\b/i);
        return out;
    }
    // A Spark ID as Element451 shows it in the "Spark Id" diff row. "Spark Id: abc123" is the usual text; the colon,
    // the capitalisation and the spacing are not relied on, and a row labelled "Spark Id" that holds just the value
    // is read too (database-v2.js reads the same way).
    const SPARK_RE = /spark[\s_-]*id\s*[:=]?\s*([^\s,|:=]+)/i;
    function sparkFrom(text, label) {
        const m = (text || '').match(SPARK_RE);
        if (m) return m[1];
        const v = (text || '').trim();
        return /^spark[\s_-]*id\s*:?$/i.test((label || '').trim()) && /^[^\s,|]{3,}$/.test(v) ? v : '';
    }
    function getSparkIds() {
        for (const row of getDiffRows()) {
            const l = sparkFrom(row.values[0].textContent, row.label), r = sparkFrom(row.values[1].textContent, row.label);
            if (l || r) return { a: l, b: r };
        }
        return { a: '', b: '' };
    }
    // Without Spark IDs the Database script cannot record a pair. If none are found for a few seconds, say so once per
    // pair, with the rows that mention "spark" (every long word or number blanked out, so no names or IDs are logged).
    const noSpark = { key: '', since: 0, logged: false };
    function reportMissingSparks(found) {
        const key = getPairKey();
        if (found || noSpark.key !== key) { noSpark.key = found ? '' : key; noSpark.since = Date.now(); noSpark.logged = false; return; }
        if (noSpark.logged || Date.now() - noSpark.since < 4000) return;
        noSpark.logged = true;
        const blank = (t) => (t || '').replace(/\s+/g, ' ').replace(/[0-9A-Za-z]{5,}/g, m => /^spark$/i.test(m) ? m : '<' + m.length + ' chars>');
        const rows = getDiffRows();
        const mention = rows.filter(r => /spark/i.test(r.label + ' ' + r.values[0].textContent + ' ' + r.values[1].textContent))
            .map(r => blank(r.label + ' | ' + r.values[0].textContent + ' | ' + r.values[1].textContent));
        console.warn('[elm2] No Spark IDs found on the pair on screen, so the Database script cannot record it. ' + rows.length + ' rows on the page; rows mentioning "spark": ' + JSON.stringify(mention));
    }

    // =========================================================
    // STATE
    // =========================================================
    let currentQueuePositionKey = '';   // "current/total" — used to detect navigation to a new pair
    let pairFirstSeenAt = 0;            // when the current pair was first seen
    // the cover while a pair is read (declared here, early: the rating code reads busyNow)
    // SCORE_WAIT_MS: how long a pair is given for Bolt's overview (and so our score) to show: the cover, the dismiss decision, the range check and
    // the wait before an auto-merge click all use it. (A skip waits up to 6 s for the rating to be saved.)
    const BUSY_MAX_MS = 8000, SCORE_WAIT_MS = 4000;
    let busySince = 0, busyGaveUp = '', busyNow = false;
    let dismissState = null;            // the auto-dismiss in progress: { key, reason, step: 'countdown' | 'dialog' | 'done', timer, t0, t1, t2 } (declared early: the database signal reads it)
    let resolutionAttempted = false;    // resolution ran for the current pair
    let awaitingMergeResult = false;
    let lastMergeContactNamesKey = '';

    function getPairKey() {
        // Prefer contact names (stable identity for the pair on screen); fall back
        // to the queue position counter if names aren't available yet.
        // The queue position is part of the key: consecutive pairs can have identical names, and
        // with names alone the script would think it was still on the same pair and stall.
        const names = getContactNames();
        const pos = getQueuePosition();
        if (names.length === 2 && names[0] && names[1]) return names.join('|') + (pos ? '#' + pos.current : '');
        return pos ? `${pos.current}/${pos.total}` : '';
    }

    // =========================================================
    // LOCKDOWN DETECTION
    // (Note: the value-text patterns below — "Spark Id:", "type: Custom",
    // "GRAD_", "Outreach_UGRD_", etc. — come from Element451's underlying
    // contact-field data, which this redesign did not change. Only the
    // container markup changed, so these regexes port over unmodified.)
    // =========================================================
    // SHA-256 of a string, as hex (synchronous, so the blocker check can stay synchronous). The forbidden-name list is
    // kept as hashes so the names themselves are not readable in this public source.
    const sha256Hex = (() => {
        const K = [], H0 = [];
        const frac = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
        for (let n = 2, c = 0; c < 64; n++) {
            let prime = true;
            for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
            if (!prime) continue;
            if (c < 8) H0[c] = frac(Math.pow(n, 1 / 2));
            K[c++] = frac(Math.pow(n, 1 / 3));
        }
        const rot = (x, n) => (x >>> n) | (x << (32 - n));
        return (str) => {
            const bytes = Array.from(new TextEncoder().encode(String(str)));
            const bitLen = bytes.length * 8;
            bytes.push(0x80);
            while (bytes.length % 64 !== 56) bytes.push(0);
            for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 0xff);
            const h = H0.slice(), w = new Array(64);
            for (let off = 0; off < bytes.length; off += 64) {
                for (let i = 0; i < 16; i++) w[i] = (bytes[off + 4 * i] << 24) | (bytes[off + 4 * i + 1] << 16) | (bytes[off + 4 * i + 2] << 8) | bytes[off + 4 * i + 3];
                for (let i = 16; i < 64; i++) {
                    const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
                    w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
                }
                let [a, b, c, d, e, f, g, k] = h;
                for (let i = 0; i < 64; i++) {
                    const t1 = (k + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
                    const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
                    k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
                }
                [a, b, c, d, e, f, g, k].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
            }
            return h.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
        };
    })();
    // SHA-256 of 'elm-forbidden-name:' + the full name in lower case (spaces collapsed). To add a name, hash it the same way:
    //   node -e "console.log(require('crypto').createHash('sha256').update('elm-forbidden-name:' + 'first last').digest('hex'))"
    const FORBIDDEN_NAME_HASHES = new Set([
        '9d9221e01137212bc56ee84d0dc05e453e5537fbcbe91819ebc6ba952f496f3e',
        '653097b81b706a0092b552cf94c6c3d5f7e04b4f22d8d2bb2f49bcb0b53e8ee4',
        '6020f882af797df81acbd5d814936904402e6fd7652ace5d28e82749bbae97f9'
    ]);
    const isForbiddenName = (name) => FORBIDDEN_NAME_HASHES.has(sha256Hex('elm-forbidden-name:' + String(name || '').toLowerCase().replace(/\s+/g, ' ').trim()));
    function isForbiddenEntry() {
        const names = getContactNames();
        for (const name of names) {
            const lower = name.toLowerCase().trim();
            if (lower.includes('test')) return { forbidden: true, reason: 'test in name', name };
            if (isForbiddenName(lower)) return { forbidden: true, reason: 'forbidden name', name };
        }
        return { forbidden: false };
    }
    function isAppealKeyword() {
        for (const row of getCheckRows()) {
            if (row.values[0].textContent.toLowerCase().includes('appeal')) return { appeal: true, row, side: 'left' };
            if (row.values[1].textContent.toLowerCase().includes('appeal')) return { appeal: true, row, side: 'right' };
        }
        return { appeal: false };
    }
    function detectActualDepartment() {
        const rows = getCheckRows();
        const isGradText = (t) => t.includes('GRAD_') || /grad student/i.test(t);
        const isIAText = (t) => t.includes('IA_') || t.includes('_IA_') || t.includes('_IA ');
        for (const row of rows) {
            const text = row.textContent;
            const isRelevantRow = text.includes('Workflows') || text.includes('Application') ||
                text.includes('Program') || text.includes('type:') || text.includes('status:');
            if (!isRelevantRow) continue;
            if ((isIAText(text) || isGradText(text)) && /status:\s*Finished/i.test(text)) {
                return { dept: 'Grad/IA', row };
            }
        }
        // Like the classic script: with no Grad/IA row, the first row is highlighted red
        // as the marker for a blocked UnderGrad entry.
        return { dept: 'UnderGrad', row: rows[0] || null };
    }
    function isWrongDepartment() {
        const dept = CFG.ALLOWED_DEPARTMENT.toLowerCase();
        if (dept === 'all') return { wrongDept: false };
        const result = detectActualDepartment();
        if (dept === 'none') return { wrongDept: true, row: result.row, reason: result.dept };
        if (result.dept.toLowerCase() === dept) return { wrongDept: false };
        return { wrongDept: true, row: result.row, reason: result.dept };
    }
    function isStudentIdMismatch() {
        for (const row of getCheckRows()) {
            const text = row.textContent;
            if (!text.includes('School Id:')) continue;
            const leftMatch = row.values[0].textContent.match(/School Id:\s*(\d+)/i);
            const rightMatch = row.values[1].textContent.match(/School Id:\s*(\d+)/i);
            if (leftMatch && rightMatch && leftMatch[1] !== rightMatch[1]) {
                return { mismatch: true, row, leftId: leftMatch[1], rightId: rightMatch[1] };
            }
        }
        return { mismatch: false };
    }
    // Every reason a pair could be blocked, whatever the settings say (the chips and the Database signal use this)
    function getAllReasons() {
        const blockers = [];
        const forbidden = isForbiddenEntry();
        if (forbidden.forbidden) blockers.push({ type: 'forbidden', ...forbidden });
        const appeal = isAppealKeyword();
        if (appeal.appeal) blockers.push({ type: 'appeal', ...appeal });
        const wrongDept = isWrongDepartment();
        if (wrongDept.wrongDept) blockers.push({ type: 'department', ...wrongDept });
        const idMismatch = isStudentIdMismatch();
        if (idMismatch.mismatch) blockers.push({ type: 'student-id-mismatch', ...idMismatch });
        return blockers;
    }
    // Appeal and Forbidden are always blockers unless ticked next to Allowed departments in the settings pane
    const isAllowedReason = (b) => (b.type === 'appeal' && CFG.ALLOW_APPEAL) || (b.type === 'forbidden' && CFG.ALLOW_FORBIDDEN);
    function getAllBlockers() { return getAllReasons().filter(b => !isAllowedReason(b)); }
    // One reason per skipped pair, by priority: Forbidden > Student ID > Grad/IA (wrong department) > Appeal.
    function blockerLabel(blockers) {
        const has = (t) => blockers.find(b => b.type === t);
        if (has('forbidden')) return 'Forbidden';
        if (has('student-id-mismatch')) return 'Student ID';
        const dept = has('department');
        if (dept) return dept.reason === 'Grad/IA' ? 'Graduate/IA' : (dept.reason || 'Department');
        if (has('appeal')) return 'Appeal';
        return blockers.length ? blockers[0].type : '';
    }
    function applyBlockStyling(blockers) {
        // Runs on every tick, so only what differs is touched (taking every class off and putting it back made the page
        // restyle a blocked pair every 750 ms).
        const rows = new Set(blockers.map(b => b.row && b.row.element).filter(Boolean));
        const cards = new Set(blockers.some(b => b.type === 'forbidden') ? getContactCards() : []);
        document.body.classList.toggle('elm2-blocked', blockers.length > 0);
        document.querySelectorAll('.elm2-blocked-row').forEach(el => { if (!rows.has(el)) el.classList.remove('elm2-blocked-row'); });
        document.querySelectorAll('.elm2-blocked-card').forEach(el => { if (!cards.has(el)) el.classList.remove('elm2-blocked-card'); });
        rows.forEach(el => { if (!el.classList.contains('elm2-blocked-row')) el.classList.add('elm2-blocked-row'); });
        cards.forEach(el => { if (!el.classList.contains('elm2-blocked-card')) el.classList.add('elm2-blocked-card'); });
    }
    // Signals the current entry's department/block status to database-v2.js
    // via document.body.dataset, same contract as the classic script.
    function updateCsvSignal() {
        const blockers = getAllReasons(); // the database still records an Appeal or Forbidden pair as one when you have allowed it
        const sparks = getSparkIds();
        const forbidden = blockers.some(b => b.type === 'forbidden' || b.type === 'student-id-mismatch');
        const appeal = blockers.find(b => b.type === 'appeal');
        // a pair being dismissed (clearly different people) is recorded in the database with "Dismissed" as its department
        if (dismissState && dismissState.key === getPairKey()) document.body.dataset.csvDept = 'Dismissed';
        else if (forbidden) document.body.dataset.csvDept = 'Forbidden';
        else if (appeal) document.body.dataset.csvDept = 'Appeal';
        else document.body.dataset.csvDept = detectActualDepartment().dept;
        if (sparks.a || sparks.b) { document.body.dataset.csvSpark1 = sparks.a; document.body.dataset.csvSpark2 = sparks.b; }
        else { delete document.body.dataset.csvSpark1; delete document.body.dataset.csvSpark2; }
        reportMissingSparks(!!(sparks.a || sparks.b));
        const choice = choiceSummary('');
        if (choice) document.body.dataset.csvChoice = choice; else delete document.body.dataset.csvChoice;
        const score = getBoltChipLevel(); // Bolt's score for the database's first column (high / medium / low)
        if (score) document.body.dataset.csvScore = score; else delete document.body.dataset.csvScore;
        // our own score (the points total of the Dedup analysis) for the database's Dedup Score column; absent until Bolt's overview has loaded
        const rating = currentRating();
        if (rating && isFinite(rating.res.points)) document.body.dataset.csvPoints = String(Math.round(rating.res.points)); else delete document.body.dataset.csvPoints;
        // (An appeal used to raise a popup here. It is now a chip beside our score, with a sentence in the write-up.)
    }

    // ---- SCORE ENGINE START (pure functions: no page access, so it can be tested on its own) ----
    // Points per field. Both sides must have the field for it to count; a missing field scores 0.
    const SCORE_W = {
        coyote: [120, -120], cas: [120, -18], dob: [40, -45], dobTypo: [25, -20],
        email: [40, 0], emailName: [15, 0], phone: [25, 0],
        first: [15, -30], firstRelated: [7, 0], last: [15, -15], lastPartial: [7, 0],
        address: [25, -3], soft: [5, 0],
        // The same address together with the exact same first and last names (not a nickname, an initial or one name inside the other): one person, not a household.
        addrName: 30, // 15 + 15 + 25 + 30 = 85: the same name at the same address is High, even when Bolt rates the pair Low (75)
        // The same phone number together with the exact same first and last names, likewise.
        phoneName: 10,
        // Two email addresses that are the same before the @ (numbers, dots and all) on different domains (ana.cruz@gmail.com and ana.cruz@yahoo.com): on top of emailName.
        emailLocal: 10,
        // Schools (the Schools row): a school the two records share, or two different California high schools (see CA_HIGH_SCHOOLS). A college or a school
        // that is not on the list never counts against the pair (people attend several colleges, and the list holds only high schools).
        schoolMatch: 5, schoolDiffer: -10,
        boltHigh: 10, boltMedium: 5, boltLow: -10, boltDifferent: -10, boltError: -5,
        applicantVsCoyote: -40,
        // Twin rule: when the first names do not match (a nickname, an initial or one name inside the other still matches) and no Coyote ID or
        // CAS ID matches, what a family shares stops counting for the pair: the same last name 0, the same address and the same birth date -30 each.
        twinLast: 0, twinAddress: -30, twinDob: -30,
        emailNameFull: 6, emailNamePartial: 4, emailNameInitial: 3, emailNameOne: 2, emailNameCap: 10, emailDobFull: 20, emailDobYear: 3, emailDobConflict: -8
    };
    const SCORE_CUT = { high: 70, medium: 45, low: 15 };
    const NICK = [['robert', 'bob', 'rob', 'bobby', 'robbie'], ['william', 'bill', 'will', 'billy', 'willy'], ['richard', 'rick', 'dick', 'rich', 'ricky'], ['james', 'jim', 'jimmy', 'jamie'],
        ['john', 'jon', 'johnny', 'jack'], ['michael', 'mike', 'mikey'], ['joseph', 'joe', 'joey'], ['thomas', 'tom', 'tommy'], ['christopher', 'chris'], ['daniel', 'dan', 'danny'],
        ['anthony', 'tony'], ['matthew', 'matt'], ['andrew', 'andy', 'drew'], ['joshua', 'josh'], ['nicholas', 'nick'], ['jonathan', 'jon', 'jonny'], ['alexander', 'alex', 'xander'],
        ['alexandra', 'alex', 'sandra'], ['samuel', 'sam', 'sammy'], ['benjamin', 'ben', 'benny'], ['edward', 'ed', 'eddie', 'ted'], ['kenneth', 'ken', 'kenny'], ['steven', 'steve', 'stephen'],
        ['elizabeth', 'liz', 'beth', 'lisa', 'eliza', 'betty'], ['jennifer', 'jen', 'jenny'], ['katherine', 'kathryn', 'catherine', 'kate', 'katie', 'kathy', 'cathy'], ['margaret', 'maggie', 'meg', 'peggy'],
        ['patricia', 'pat', 'patty', 'trish'], ['rebecca', 'becky', 'becca'], ['victoria', 'vicky', 'tori'], ['jessica', 'jess', 'jessie'], ['samantha', 'sam', 'sammy'], ['stephanie', 'steph'],
        ['christina', 'christine', 'chris', 'tina'], ['deborah', 'debbie', 'deb'], ['susan', 'sue', 'suzy'], ['isabella', 'isabel', 'bella', 'izzy'], ['guadalupe', 'lupe'], ['jose', 'joe'],
        ['francisco', 'frank', 'paco', 'pancho'], ['ricardo', 'rick', 'ricky'], ['eduardo', 'ed', 'eddie'], ['fernando', 'fern', 'nando'], ['roberto', 'rob', 'bob']];
    const scFold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const scBlank = (s) => !s || /^[-–—\s]*$/.test(String(s));
    function scDate(s) {
        s = String(s || '').trim(); if (scBlank(s)) return null;
        let y, m, d, r;
        if ((r = s.match(/\b(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})\b/))) { y = +r[1]; m = +r[2]; d = +r[3]; }
        else if ((r = s.match(/\b(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})\b/))) { m = +r[1]; d = +r[2]; y = +r[3]; if (r[3].length === 2) y += y > 30 ? 1900 : 2000; } // only a year written with 2 digits is expanded: 0009 is year 9, not 2009
        else if ((r = s.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})\b/))) { const mi = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(r[1].slice(0, 3).toLowerCase()); if (mi < 0) return null; m = mi + 1; d = +r[2]; y = +r[3]; }
        else return null;
        if (!scValidDob(y, m, d)) return null;
        return String(y) + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    }
    // A birth date only counts (match or mismatch) when both records hold a valid one: a real calendar day (no February 30), from 1920 on,
    // and at least 10 years ago (not a future date, or today's date entered as a placeholder). An invalid date reads as no date at all.
    const DOB_MIN_YEAR = 1920, DOB_MIN_AGE = 10;
    function scValidDob(y, m, d) {
        if (!(y >= DOB_MIN_YEAR) || !(m >= 1 && m <= 12) || !(d >= 1)) return false;
        if (d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return false; // the day exists in that month (leap years included)
        const now = new Date();
        return Date.UTC(y, m - 1, d) <= Date.UTC(now.getUTCFullYear() - DOB_MIN_AGE, now.getUTCMonth(), now.getUTCDate());
    }
    // Two dates one typo apart: a single digit wrong, or the day and month swapped.
    function scDateTypo(a, b) {
        const x = a.replace(/-/g, ''), y = b.replace(/-/g, '');
        let diff = 0; for (let i = 0; i < 8; i++) if (x[i] !== y[i]) diff++;
        if (diff <= 1) return true;
        return a.slice(0, 4) === b.slice(0, 4) && a.slice(5, 7) === b.slice(8, 10) && a.slice(8, 10) === b.slice(5, 7);
    }
    // ---- schools: "Patriot High School (054159)", the name with the school's code in brackets, one school or several in one value ----
    // The name is compared without the code, punctuation and a trailing "school" (the form the high school list is kept in; "Highschool" and "H.S." read as
    // "high"); when both carry a code, the codes decide (two schools can share a name). Misspellings are allowed: a name that is not on the list is matched to the
    // closest name on it (within a few letters, scaled to its length, and never when two different schools are equally close).
    function scSchoolKey(s) {
        const k = scFold(String(s || '').replace(/\([^)]*\)/g, ' ')).replace(/\bthe\b/g, ' ').replace(/\bhigh ?schools?\b/g, 'high').replace(/\bh s\b/g, 'high').replace(/\s+/g, ' ').trim();
        const w = k.split(' ');
        const last = w[w.length - 1];
        // a last word that is "school" misspelled (Scool, Schol, Shcool, Schoool) goes too
        return w.length > 1 && (last === 'school' || (last.length >= 4 && last.length <= 7 && scEdit(last, 'school', 2) <= 2)) ? w.slice(0, -1).join(' ') : k;
    }
    const scSchoolCode = (s) => { const m = /\((\d{4,7})\)/.exec(String(s || '')); return m ? m[1] : ''; };
    function scSchoolsOf(v) {
        v = String(v || '').trim(); if (scBlank(v)) return [];
        const coded = v.match(/[^()]+?\(\d{4,7}\)/g); // several schools in one value: each ends at its code
        const parts = coded && coded.length >= 2 ? coded : v.split(/\s*[;\n]\s*/);
        return parts.map(x => x.replace(/^[\s,;]+/, '').trim()).filter(x => scSchoolKey(x));
    }
    // Levenshtein distance between two names, or max + 1 when it is more than max (the work stops early)
    function scEdit(a, b, max) {
        if (Math.abs(a.length - b.length) > max) return max + 1;
        let prev = []; for (let j = 0; j <= b.length; j++) prev.push(j);
        for (let i = 1; i <= a.length; i++) {
            const cur = [i]; let low = i;
            for (let j = 1; j <= b.length; j++) { const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); cur.push(v); if (v < low) low = v; }
            if (low > max) return max + 1;
            prev = cur;
        }
        return prev[b.length];
    }
    const scSchoolSlack = (k) => k.length < 6 ? 0 : k.length < 12 ? 1 : k.length < 20 ? 2 : 3; // misspelled letters allowed, by the length of the name
    const schoolCanonCache = new Map();
    // the name of the high school on the list that this name is, allowing misspellings; '' when it is not one
    function scHighSchoolName(x) {
        const k = scSchoolKey(x);
        if (!k) return '';
        if (CA_HIGH_SCHOOLS.has(k)) return k;
        if (schoolCanonCache.has(k)) return schoolCanonCache.get(k);
        const slack = scSchoolSlack(k);
        let best = '', bestD = slack + 1, tie = false;
        if (slack) CA_HIGH_SCHOOLS.forEach(c => {
            const d = scEdit(k, c, slack);
            if (d < bestD) { best = c; bestD = d; tie = false; } else if (d === bestD && c !== best) tie = true;
        });
        const out = tie ? '' : best;
        schoolCanonCache.set(k, out);
        return out;
    }
    function scSameSchool(x, y) {
        const cx = scSchoolCode(x), cy = scSchoolCode(y);
        if (cx && cy) return cx === cy;
        const kx = scSchoolKey(x), ky = scSchoolKey(y);
        if (kx === ky) return true;
        const hx = scHighSchoolName(x), hy = scHighSchoolName(y);
        if (hx && hy) return hx === hy; // both are the same school on the list, however each was spelled
        const slack = Math.min(scSchoolSlack(kx), scSchoolSlack(ky)); // two names that are not on the list (colleges): a misspelling is allowed too
        return slack > 0 && scEdit(kx, ky, slack) <= slack;
    }
    const scIsHighSchool = (x) => !!scHighSchoolName(x);
    const scPhone = (s) => { const d = String(s || '').replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : ''; };
    const scDigits = (s) => String(s || '').replace(/\D/g, '').replace(/^0+/, '');
    // One name inside the other, word for word: every word of the shorter (2+ letters) is a word of the longer, which has more.
    // "Lan" within "Tran Mai Lan", "Lan Mai Vo" within "Tran Mai Lan Vo": a full name typed into one field, or a family name
    // put first on one record.
    function scNameWithin(x, y) {
        const a = scFold(x).split(' ').filter(t => t.length >= 2), b = scFold(y).split(' ').filter(t => t.length >= 2);
        const [s, l] = a.length <= b.length ? [a, b] : [b, a];
        return s.length > 0 && l.length > s.length && s.every(t => l.includes(t));
    }
    function scRelatedFirst(a, b) {
        if (!a || !b) return false;
        if (a[0] === b[0] && (a.length === 1 || b.length === 1)) return true; // an initial
        if (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a))) return true;
        return NICK.some(g => g.includes(a) && g.includes(b));
    }
    // What the digits in an email name could be: a full date of birth, a birth year, or nothing useful.
    function scEmailDigits(local) {
        const out = [];
        (String(local).match(/\d+/g) || []).forEach(run => {
            const ok = (y, m, d) => y >= 1950 && y <= 2012 && m >= 1 && m <= 12 && d >= 1 && d <= 31;
            const p2 = (n) => String(n).padStart(2, '0');
            const yy = (n) => n > 26 ? 1900 + n : 2000 + n;
            if (run.length === 8) {
                let m = +run.slice(0, 2), d = +run.slice(2, 4), y = +run.slice(4);
                if (ok(y, m, d)) out.push({ full: y + '-' + p2(m) + '-' + p2(d) });
                y = +run.slice(0, 4); m = +run.slice(4, 6); d = +run.slice(6);
                if (ok(y, m, d)) out.push({ full: y + '-' + p2(m) + '-' + p2(d) });
            } else if (run.length === 6) {
                const m = +run.slice(0, 2), d = +run.slice(2, 4), y = yy(+run.slice(4));
                if (ok(y, m, d)) out.push({ full: y + '-' + p2(m) + '-' + p2(d) });
            } else if (run.length === 4 && +run >= 1950 && +run <= 2012) out.push({ year: +run });
        });
        return out;
    }
    // How well an email name fits a person's name: 'full' (first and last), 'initial' (first initial and last) or null.
    // How much of a person's name is in an email's name part (the part before the @):
    //   'full'    the first name and the last name (or one word of a last name of several: Soto of Del Rio Soto)  maria.soto
    //   'partial' the first 3+ letters of the first name and the last name                                              mar.soto, marisoto
    //   'initial' the first initial and the last name                                                                   msoto, sotom
    //   'one'     only the first name or only the last name (4+ letters)                                                maria2008, soto.m... (no initial)
    function scEmailName(local, first, last) {
        const letters = String(local).toLowerCase().replace(/[^a-z]/g, '');
        const f = scFold(first).replace(/ /g, '');
        const lastWords = scFold(last).split(' ').filter(t => t.length >= 3);
        const whole = scFold(last).replace(/ /g, '');
        if (whole.length >= 3 && !lastWords.includes(whole)) lastWords.push(whole);
        const l = lastWords.filter(t => letters.includes(t)).sort((a, b) => b.length - a.length)[0] || '';
        if (l) {
            const rest = letters.replace(l, ' ');
            if (f.length >= 3 && rest.includes(f)) return 'full';
            if (f.length >= 3) for (let k = Math.min(f.length - 1, 6); k >= 3; k--) { if (rest.includes(f.slice(0, k))) return 'partial'; }
            const toks = String(local).toLowerCase().split(/[^a-z0-9]+/).map(t => t.replace(/\d/g, '')).filter(Boolean);
            if (f && (toks.includes(f[0]) || letters.startsWith(f[0] + l) || letters.endsWith(l + f[0]))) return 'initial';
            return l.length >= 4 ? 'one' : null;
        }
        return f.length >= 4 && letters.includes(f) ? 'one' : null;
    }
    const EMAIL_NAME_SLOT = { full: 'emailNameFull', partial: 'emailNamePartial', initial: 'emailNameInitial', one: 'emailNameOne' };
    // ---- the rating as data: which rules applied (never any names, dates or contact details) ----
    // A rated pair is remembered as the list of scoring rules ("slots") that applied to it, such as "dob.0,first.0,last.0,soft.0*2", not as the
    // rating it came to. The list's chips are then re-rated with the weights in force now: change a weight and every remembered pair follows,
    // without being opened again. A slot is a name in SCORE_W, plus .0 (the match weight) or .1 (the mismatch weight) for the paired ones.
    // scorePair builds the slots and scoreSlots turns them into points and a rating, so there is one place that decides what a rating is.
    const SLOT_STRONG = ['coyote.0', 'cas.0', 'dob.0', 'email.0', 'phone.0', 'address.0', 'addrName'], SLOT_HARD = ['coyote.1']; // different CAS IDs are not hard: a student can apply more than once
    function slotWeight(slot) {
        const m = /^(\w+)\.(\d)$/.exec(slot);
        const w = m ? SCORE_W[m[1]] : SCORE_W[slot];
        const v = m ? (Array.isArray(w) ? w[+m[2]] : undefined) : w;
        return typeof v === 'number' ? v : null; // null: not a slot of this engine
    }
    // slots: { slot: how many times it applied } -> { points, level, hard, strong }, or null when a slot is not one of this engine's
    const RETIRED_SLOTS = ['gender.0']; // gender is no longer scored; a remembered rating that holds it is re-rated without it
    // A rating remembered before the twin rule (UI 2.320) holds the plain slots: the twin rule is applied to it here, the same way scorePair does.
    const TWIN_SLOTS = { 'last.0': 'twinLast', 'lastPartial.0': 'twinLast', 'address.0': 'twinAddress', 'dob.0': 'twinDob' };
    function twinSlots(slots) {
        if (!slots['first.1'] || slots['coyote.0'] || slots['cas.0']) return slots;
        const out = {};
        Object.keys(slots).forEach(k => { const t = TWIN_SLOTS[k] || k; out[t] = (out[t] || 0) + slots[k]; });
        return out;
    }
    function scoreSlots(slots) {
        slots = twinSlots(slots);
        let pts = 0, nameFit = 0, strong = 0, hard = false;
        for (const slot of Object.keys(slots)) {
            if (RETIRED_SLOTS.includes(slot)) continue;
            const n = slots[slot], w = slotWeight(slot);
            if (w === null) return null;
            if (slot === 'emailNameFull' || slot === 'emailNamePartial' || slot === 'emailNameInitial' || slot === 'emailNameOne') { nameFit += n * w; continue; } // together they are capped (below)
            pts += n * w;
            if (SLOT_STRONG.includes(slot)) strong += n;
            if (SLOT_HARD.includes(slot)) hard = true;
        }
        pts += Math.min(SCORE_W.emailNameCap, nameFit);
        // The rating is the points alone (70+ High, 45+ Medium), except that a hard conflict (different Coyote IDs) is always Low.
        // (strong, the count of strong matches, is kept for the console and the remembered ratings; it no longer decides anything.)
        let level = pts >= SCORE_CUT.high ? 'high' : pts >= SCORE_CUT.medium ? 'medium' : 'low';
        if (hard) level = 'low';
        return { points: pts, level, hard, strong };
    }
    const slotsToString = (slots) => Object.keys(slots).sort().map(k => slots[k] > 1 ? k + '*' + slots[k] : k).join(',');
    function slotsFromString(str) {
        if (typeof str !== 'string') return null;
        const out = {};
        for (const part of (str === '' ? [] : str.split(','))) {
            const m = /^([A-Za-z0-9.]+)(?:\*(\d{1,2}))?$/.exec(part);
            if (!m) return null;
            out[m[1]] = m[2] ? +m[2] : 1;
        }
        return out;
    }
    // ev = { A: {...}, B: {...}, bolt: {level, different} }; a side has first, last, dob, emails[], phone, coyote, cas, studentType, level, school, applicant.
    // ev.addrState: 'match' | 'mismatch' | null (the page's own address comparer decides). Returns the points, the rating and the reasons.
    function scorePair(ev) {
        const A = ev.A || {}, B = ev.B || {}, items = [], slots = {};
        const W = SCORE_W;
        const add = (key, label, pts, kind, phrase, extra) => {
            items.push(Object.assign({ key, label, pts, kind, phrase }, extra || {}));
            if (extra && extra.slot) slots[extra.slot] = (slots[extra.slot] || 0) + 1;
        };
        const both = (a, b) => !scBlank(a) && !scBlank(b);
        // IDs
        [['coyote', 'Coyote ID'], ['cas', 'CAS ID']].forEach(([k, label]) => {
            const a = scDigits(A[k]), b = scDigits(B[k]);
            if (a && b) {
                const viaMail = k === 'coyote' && (A.coyoteFrom === 'email' || B.coyoteFrom === 'email') ? ', one read from a coyote.csusb.edu email' : '';
                if (a === b) { add(k, label, W[k][0], 'for', 'the same ' + label + ' (' + A[k] + viaMail + ')', { strong: true, slot: k + '.0' }); }
                else if (viaMail) { /* an ID read from an email only confirms: a mistyped email must not make a hard conflict */ }
                // different Coyote IDs are a hard conflict; different CAS IDs are a small penalty, since a student can have several applications
                else { add(k, label, W[k][1], 'against', 'different ' + label + 's (' + A[k] + ' and ' + B[k] + ')' + (k === 'cas' ? ', which can be two applications' : ''), { hard: k === 'coyote', slot: k + '.1' }); }
            }
        });
        // applicant with no Coyote ID against a contact that has one
        const appSide = A.applicant ? 'A' : B.applicant ? 'B' : null;
        if (appSide) {
            const app = appSide === 'A' ? A : B, other = appSide === 'A' ? B : A;
            if (!scDigits(app.coyote) && scDigits(other.coyote)) add('appCoyote', 'Applicant vs Coyote ID', W.applicantVsCoyote, 'against', 'one record is an applicant with no Coyote ID, while the other already has one (' + other.coyote + ')', { slot: 'applicantVsCoyote' });
        }
        // Names are compared first: different first names (not a nickname, an initial or one name inside the other) with no matching Coyote ID or
        // CAS ID turn on the twin rule, under which a shared last name, address and birth date count against the pair instead of for it.
        const fa = scFold(A.first), fb = scFold(B.first), la = scFold(A.last), lb = scFold(B.last);
        let firstState = null, lastState = null;
        if (fa && fb) firstState = fa === fb ? 'same' : scNameWithin(fa, fb) ? 'within' : scRelatedFirst(fa, fb) ? 'related' : 'differ';
        if (la && lb) lastState = la === lb ? 'same' : (la.split(' ').some(t => t.length > 2 && lb.split(' ').includes(t)) ? 'partial' : 'differ');
        const twin = firstState === 'differ' && !slots['coyote.0'] && !slots['cas.0'];
        // DOB
        const da = scDate(A.dob), db = scDate(B.dob);
        if (da && db) {
            if (da === db && twin) add('dob', 'Date of birth', W.twinDob, 'against', 'the same date of birth with different first names (as twins have) (' + da + ')', { twin: true, slot: 'twinDob' });
            else if (da === db) { add('dob', 'Date of birth', W.dob[0], 'for', 'the same date of birth (' + da + ')', { strong: true, slot: 'dob.0' }); }
            else if (scDateTypo(da, db)) add('dob', 'Date of birth', W.dobTypo[1], 'against', 'dates of birth that are one typo apart (' + da + ' and ' + db + ')', { typo: true, slot: 'dobTypo.1' });
            else { add('dob', 'Date of birth', W.dob[1], 'against', 'different dates of birth (' + da + ' and ' + db + ')', { clear: true, slot: 'dob.1' }); }
        }
        // Email: exact, or the same name part (on a different domain, or with different numbers: maria.soto444 and maria.soto1111,
        // a person making a new address). Numbers, dots, dashes and underscores are left out of that comparison; at least 5 letters
        // must remain, so short initials (jd1, jd2) do not count.
        const ea = (A.emails || []).map(e => e.toLowerCase()), eb = (B.emails || []).map(e => e.toLowerCase());
        const emailCore = (e) => e.split('@')[0].replace(/\+.*/, '').replace(/[^a-z]/g, '');
        if (ea.length && eb.length) {
            const exact = ea.find(e => eb.includes(e));
            let core = null;
            if (!exact) ea.forEach(x => eb.forEach(y => { if (!core && emailCore(x).length >= 5 && emailCore(x) === emailCore(y)) core = [x.split('@')[0], y.split('@')[0]]; }));
            if (exact) { add('email', 'Email', W.email[0], 'for', 'the same email address (' + exact + ')', { strong: true, slot: 'email.0' }); }
            else if (core) {
                add('email', 'Email', W.emailName[0], 'for', core[0] === core[1] ? 'email addresses with the same name part (' + core[0] + ')' : 'email addresses with the same name part, apart from the numbers (' + core[0] + ' and ' + core[1] + ')', { slot: 'emailName.0' });
                // the whole name before the @ is the same, numbers and all, only the domain differs: extra points
                if (core[0] === core[1]) add('emailLocal', 'Email', W.emailLocal, 'for', 'the exact same email name on different domains (' + core[0] + ')', { slot: 'emailLocal' });
            }
            else add('email', 'Email', 0, 'info', 'different email addresses (people often have several)');
        }
        // Phone
        const pa = scPhone(A.phone), pb = scPhone(B.phone);
        if (pa && pb) { if (pa === pb) { add('phone', 'Phone', W.phone[0], 'for', 'the same phone number (' + A.phone + ')', { strong: true, slot: 'phone.0' }); } else add('phone', 'Phone', 0, 'info', 'different phone numbers'); }
        // Names (compared above)
        if (firstState === 'same') add('first', 'First name', W.first[0], 'for', 'the same first name', { nameFor: 'first', slot: 'first.0' });
        else if (firstState === 'within') add('first', 'First name', W.first[0], 'for', 'the same first name, one name inside the other (' + (A.first.length <= B.first.length ? A.first + ' in ' + B.first : B.first + ' in ' + A.first) + ')', { nameFor: 'first', within: true, slot: 'first.0' });
        else if (firstState === 'related') add('first', 'First name', W.firstRelated[0], 'for', 'similar first names (' + A.first + ' and ' + B.first + ')', { nameFor: 'first', slot: 'firstRelated.0' });
        else if (firstState === 'differ') add('first', 'First name', W.first[1], 'against', 'different first names (' + A.first + ' and ' + B.first + ')', { slot: 'first.1' });
        if (twin && (lastState === 'same' || lastState === 'partial')) add('last', 'Last name', W.twinLast, 'info', (lastState === 'same' ? 'the same last name' : 'overlapping last names (' + A.last + ' and ' + B.last + ')') + ', which family members share, so it does not count with different first names', { twin: true, slot: 'twinLast' });
        else if (lastState === 'same') add('last', 'Last name', W.last[0], 'for', 'the same last name', { nameFor: 'last', slot: 'last.0' });
        else if (lastState === 'partial') add('last', 'Last name', W.lastPartial[0], 'for', 'overlapping last names (' + A.last + ' and ' + B.last + ')', { nameFor: 'last', slot: 'lastPartial.0' });
        else if (lastState === 'differ') add('last', 'Last name', W.last[1], 'against', 'different last names (' + A.last + ' and ' + B.last + ')', { slot: 'last.1' });
        // Address
        if (ev.addrState === 'match' && twin) add('address', 'Address', W.twinAddress, 'against', 'the same address with different first names (family members often share one)', { twin: true, slot: 'twinAddress' });
        else if (ev.addrState === 'match') { add('address', 'Address', W.address[0], 'for', 'the same address', { strong: true, slot: 'address.0' }); }
        else if (ev.addrState === 'mismatch') add('address', 'Address', W.address[1], 'against', 'different addresses (people move)', { slot: 'address.1' });
        // The same address with the exact same first and last names: extra points (it can only be one person: not twins, which have different first names)
        // (not when both records hold valid birth dates that clearly differ: a father and son can share a name and an address)
        const dobClash = !!(da && db && da !== db && !scDateTypo(da, db));
        if (ev.addrState === 'match' && firstState === 'same' && lastState === 'same' && !dobClash) add('addressName', 'Same name at the same address', W.addrName, 'for', 'the exact same name at the same address', { strong: true, slot: 'addrName' });
        // The same phone number with the exact same first and last names: extra points, the same way
        if (pa && pb && pa === pb && firstState === 'same' && lastState === 'same' && !dobClash) add('phoneName', 'Same name with the same phone', W.phoneName, 'for', 'the exact same name with the same phone number', { slot: 'phoneName' });
        // Soft fields
        [['studentType', 'Student type'], ['level', 'Academic level']].forEach(([k, label]) => {
            if (both(A[k], B[k]) && scFold(A[k]) === scFold(B[k])) add(k, label, W.soft[0], 'for', 'the same ' + label.toLowerCase(), { slot: 'soft.0' });
        });
        // Schools: one they share earns points; two different high schools (both on the list, none in common) cost points
        const sa = A.schools || scSchoolsOf(A.school), sb = B.schools || scSchoolsOf(B.school);
        if (sa.length && sb.length) {
            const shared = sa.find(x => sb.some(y => scSameSchool(x, y)));
            if (shared) add('school', 'Schools', W.schoolMatch, 'for', 'the same school (' + shared.replace(/\s*\([^)]*\)\s*$/, '') + ')', { slot: 'schoolMatch' });
            else {
                const ha = sa.find(scIsHighSchool), hb = sb.find(scIsHighSchool);
                if (ha && hb) add('school', 'Schools', W.schoolDiffer, 'against', 'different high schools (' + ha.replace(/\s*\([^)]*\)\s*$/, '') + ' and ' + hb.replace(/\s*\([^)]*\)\s*$/, '') + ')', { slot: 'schoolDiffer' });
            }
        }
        // Name and birth date hidden in the email addresses
        let emFit = 0; const emNotes = [];
        [[A, B, 'A'], [B, A, 'B']].forEach(([own, other]) => {
            (own.emails || []).forEach(e => {
                const local = e.split('@')[0].replace(/\+.*/, '');
                // the other record's name in this record's email, in full or in part (counted whether or not the names on the two records match)
                const fit = scEmailName(local, other.first, other.last);
                if (fit) { const sl = EMAIL_NAME_SLOT[fit]; if (emFit < W.emailNameCap) { emFit = Math.min(W.emailNameCap, emFit + W[sl]); emNotes.push(local); slots[sl] = (slots[sl] || 0) + 1; } }
                const odob = scDate(other.dob), owndob = scDate(own.dob);
                if (!owndob && odob) scEmailDigits(local).forEach(g => {
                    if (g.full && g.full === odob) { add('emailDob', 'DOB in email', W.emailDobFull, 'for', 'a birth date in the email address (' + local + ') that matches the other record', { slot: 'emailDobFull' }); }
                    else if (g.full) add('emailDob', 'DOB in email', W.emailDobConflict, 'against', 'a birth date in the email address (' + local + ') that does not match the other record', { slot: 'emailDobConflict' });
                    else if (g.year && odob.slice(0, 4) === String(g.year)) add('emailDob', 'DOB in email', W.emailDobYear, 'for', 'the birth year in the email address (' + local + ')', { slot: 'emailDobYear' });
                });
            });
        });
        if (emFit) add('emailNameHint', 'Name in email', emFit, 'for', 'an email address that contains the other record\'s name (' + emNotes.join(', ') + ')');
        // Bolt's own view
        const bl = ev.bolt && ev.bolt.level;
        // Bolt saying "different people" takes back its High / Medium bonus: no points for the rating, only the penalty below
        const boltDiff = !!(ev.bolt && ev.bolt.different);
        if (bl === 'high' && !boltDiff) add('bolt', 'Bolt', W.boltHigh, 'for', 'Bolt rated the pair High', { slot: 'boltHigh' });
        else if (bl === 'medium' && !boltDiff) add('bolt', 'Bolt', W.boltMedium, 'for', 'Bolt rated the pair Medium', { slot: 'boltMedium' });
        else if (bl === 'low') add('bolt', 'Bolt', W.boltLow, 'against', 'Bolt rated the pair Low', { slot: 'boltLow' });
        else if (ev.bolt && ev.bolt.error) add('bolt', 'Bolt', W.boltError, 'against', "Bolt's own analysis failed (its score shows Error)", { slot: 'boltError' });
        if (boltDiff) add('boltDifferent', 'Bolt "different people"', W.boltDifferent, 'against', 'Bolt flagged them as different people', { slot: 'boltDifferent' });
        // totals: the points and the rating come from the slots (shared with the list's re-rating); the items are the reasons in words
        const rated = scoreSlots(slots);
        const keyFields = ['coyote', 'cas', 'dob', 'email', 'phone'];
        const present = keyFields.filter(k => k === 'dob' ? (da && db) : k === 'email' ? (ea.length && eb.length) : k === 'phone' ? (pa && pb) : (scDigits(A[k]) && scDigits(B[k])));
        const missing = keyFields.filter(k => !present.includes(k));
        const thin = !present.some(k => k === 'coyote' || k === 'cas') && present.length < 2;
        const twins = items.some(i => i.twin && i.pts < 0); // a shared address or birth date with different first names: the Twins? chip
        return { points: rated.points, level: rated.level, hard: rated.hard, strong: rated.strong, slots, items, missing, thin, twins, different: rated.points < SCORE_CUT.low };
    }
    // ---- HIGH SCHOOLS START (generated by scripts/build-high-schools.js: do not edit by hand) ----
    const CA_HIGH_SCHOOLS = new Set('180 program|21st century learning institute|a phillip randolph leadership academy charter|abc secondary|able center|able charter|abraham lincoln alternative|abraham lincoln continuation|abraham lincoln high|abraham lincoln senior high|abraxas continuation high|abraxis charter|academia avance charter|academics responsibility charter|academies of antelope valley|academies of education and empowerment at carson high|academy|academy charter|academy community day|academy for academic excellence|academy for career education charter|academy for change|academy for recording arts|academy of arts and sciences el cajon middle and high|academy of arts and sciences los angeles|academy of arts and sciences oxnard ventura|academy of arts and sciences sonoma|academy of arts and sciences thousand oaks simi valley|academy of canyons|academy of careers and exploration|academy of creative technologies antelope valley|academy of inland empire|academy of innovation|academy of innovative arts|academy of media arts|academy of medical arts at carson high|academy of medical health sciences at roosevelt high|academy of personalized learning|academy of redwoods|academy of science and engineering|academy sf mcateer|acalanes center for independent study|acalanes high|accelerated charter high|access academy|access county community|access juvenile hall|ace charter high|achieve charter high|adelante continuation high|adelante high|adelante tk 12 online academy|adelanto high|adolescent day treatment at dewitt|adolfo camarillo high|adrian wilcox high|adult transition program|advanced achievement academy|advanced instructional model|advanced learning academy|advent academy|advent community day|aerostem academy|afflerbaugh paige|afflerbaugh paige camp|aggeler community day|agnes j johnson charter|agoura high|agua caliente high|ahwahnee high|aims college prep high|alabama hills community day|alain leroy locke 3 college preparatory academy|alain leroy locke college preparatory academy|alameda city unified alternative educ|alameda community learning center|alameda county community|alameda county juvenile hall court|alameda county opportunity|alameda high|alameda science and technology institute|alba|albany high|albert einstein academy for letters arts and sciences|albert einstein academy for letters arts and sciences ventura county|albert einstein academy for letters arts sciences odyssey|albert einstein continuation|albert powell continuation|albor charter|alder grove charter|alessandro|alessandro high|alexander hamilton senior high|alfonso b perez special education center|alhambra community day|alhambra high|alhambra independent study|alhambra senior high|alice m worsley|alisal high|aliso niguel high|all tribes charter|alliance alice m baxter college ready high|alliance cindy and bill simon technology academy high|alliance college ready academy high no 7|alliance collins family college ready high|alliance dr olga mohan high|alliance gertz ressler richard merkin 6 12 complex|alliance judy ivie burton technology academy high|alliance leichtman levine ff high|alliance marc eva stern math and science|alliance margaret m bloomfield technology academy high|alliance marine innovation and technology 6 12 complex|alliance morgan mckinzie high|alliance ouchi o donovan 6 12 complex|alliance patti and peter neuwirth leadership academy|alliance piera barbaglia shaheen health services academy|alliance renee and meyer luskin academy high|alliance susan and eric smidt technology high|alliance ted k tajima high|alliance tennenbaum family technology high|almanor high|alpaugh senior high|alpha charter|alpha cindy avitia high|alpine county secondary community day|alpine county special education|alpine tahoe community|alps view high|alta loma high|alta vista academy|alta vista alternative high|alta vista high|alta vista innovation high|alta vista public|alta vista south public charter|alternative center|alternative education center|alternative education independent study|alternative education learning center charter|alternative education san joaquin high|alternative education work center|alternative family education|alternative for change|alternative learning academy at conley caraballo high|alternative learning center|alternative learning ctr|alternative opportunity|alternative opportunity programs|alternative placement academy community day|alternatives in action|altus schools audeo|altus schools charter school of san diego|altus schools coachella valley|altus schools coastal|altus schools east county|altus schools mirus|altus schools north county|altus schools riverside county|altus schools south bay|alvord alternative continuation high|alvord alternative education center|alvord community day|alvord high|alvord motivation center|amador county rop|amador county special education|amador high|amador valley high|ambassador global leadership|ambassador phillip v sanchez ii public charter|ambassador phillip v sanchez public charter|ambrose elementary|amelia earhart continuation|american canyon high|american high|american indian academy|american legion high|american river charter|amistad high|anacapa adult transition program|anaheim high|anahuacalmecac international preparatory high of north america|anahuacalmecac international university preparatory of north america|analy high|anderson|anderson community day|anderson community day transition|anderson high|anderson new technology high|anderson valley charter network|anderson valley junior senior high|anderson w clark magnet high|andrew p hill high|angel s gate|angelo rodriguez high|angels creek community day|animo city of champions charter high|animo college preparatory academy|animo compton charter|animo film and theater arts charter high|animo inglewood charter high|animo jackie robinson high|animo justice charter high|animo leadership high|animo locke ace academy|animo locke charter high 3|animo locke ii college preparatory academy|animo locke technology high|animo pat brown|animo ralph bunche charter high|animo south los angeles charter|animo venice charter high|animo watts college preparatory academy|ann sobrato high|antelope high|antelope valley high|antelope valley learning academy|antelope valley rop|antelope view charter|antioch high|anzar high|apex academy|apollo high|apple valley high|applied technology center|aptos high|aragon high|arbuckle alternative high|arcadia high|arcata educational resource center|arcata high|archie williams high|architecture construction engineering charter high|archway academy|arena high|arete charter academy|argonaut high|argus high|arise high|ark independent studies|arleta high|arleta high of science math related technologies|arlington high|armijo high|arnold high|arnold o beckman high|arrow high|arroyo grande high|arroyo high|arroyo high academy of scientific exploration|arroyo high arts theatre entertain mag|arroyo high social justice humanitas academy|arroyo high technology preparatory academy|arroyo paseo charter high|arroyo valley high|art s charter|artesia high|artesian oaks|arthur a benjamin health professions high|artlab at sonia sotomayor learning academics|arts ethics academy wasc accredited charter high|arvin high|asa charter|asawa sf sch of arts a public|ashjian educational center court s|aspen ridge public|aspire alexander twilight secondary academy|aspire benjamin holt college preparatory academy|aspire california college preparatory academy|aspire community day|aspire east palo alto phoenix academy|aspire golden state college preparatory academy|aspire langston hughes academy|aspire lionel wilson college preparatory academy|aspire ollin university preparatory academy|aspire pacific academy|aspire richmond ca college preparatory academy|aspire stockton 6 12 secondary academy|aspire vanguard college preparatory academy|assurance learning academy|atascadero choices in education academy|atascadero high|atkinson academy charter|atlas learning academy|atwater high|audeo valley charter|augustus f hawkins high b community health advocates|augustus f hawkins high c responsible indigenous social entrepreneurship|augustus hawkins high|aurora high|aurora learning center|avalon k 12|avenal high|aveson global leadership academy|aviva center|azusa community day center|azusa high|b roberto cruz leadership academy|back bay high|baden high|bailey|baker high|baker valley community day|bakersfield high|balboa high|baldwin park alternative|baldwin park community day|baldwin park high|banning academies of creative and innovative sciences|banning high|banning independent study|bar o|barley flats camp|barnum high|barstow high|bases learning center|bassett senior high|bay area school for independent study b a s i s|bay area technology|bay senior high|baypoint preparatory academy|bayshore preparatory charter|bayside community day|bayview essential school of music art and social justice|be tech|beach k 12 independent study|bear creek high|bear river high|bear valley high|beaumont middle college high|beaumont senior high|beckwourth high|bell gardens high|bell senior high|bella vista high|bellflower alternative education center|bellflower high|belmont senior high|ben lomond youth conservation camp|benicia high|benjamin banneker career and transition center|benjamin franklin senior high|benton community day|berenece carlson home hospital|berkeley high|berkeley technology academy|berryessa community|bert corona charter high|beverly hills high|bidwell continuation high|bidwell point high|big bear high|big picture educational academy|big picture learning windsor|big pine academy|big pine high|big valley jr sr high|biggs high|biggs intermediate community day|biggs secondary community day|bill m manes high|birmingham community charter high|bishop independent study|bishop union high|bitney prep high|bitney springs charter high|black diamond high|black oak mine community day|black rock alternative continuation|blair high|bloomington high|blue heron|blue mountain wilderness|blue ridge|blue ridge academy|blue ridge high|bob murphy community|bolsa grande high|bonita high|bonita unified alternative ed|bonita vista senior high|bonsall charter academy for learning|bonsall high|boron junior senior high|borrego springs high|bostonia global|bounce back independent study high|bowman high|boyle heights continuation|boynton high|boys academic leadership academy|boys and girls club academy|boys club sld off campus|boys ranch|boys republic community day ce|boys republic high|branham high|bravo lake high|brawley community|brawley union high|brea canyon high|brea olinda alternative educ prog|brea olinda high|brenkwitz high|bret harte union high|bridge academy|bridgepoint high|bridges|bridges community based school north county consortium|bridges community day|briones|bristlecone community day|broadway high|brookfield engineering science technology academy|buchanan high|buckingham collegiate charter academy|buena high|buena park high|buena vista continuation high|buena vista high|buena vista virtual academy|buhach colony high|bullard high|bunche continuation high|burbank high|burbank unified independent learning academy|burbank usd community day|burlingame high|burney community day|burney junior senior high|burroughs high|burton academic high|burton horizon academy|busd school of opportunity|business and information technology high|business entrepreneurial school of technology high|butte county community|butte county special education|butte valley high|butte view high|butterfield charter|c a l i s independent study|c k mcclatchy high|c morley sellery special education center|c w washintgon|cabello student support center|cabrillo high|cabrillo point academy|cache creek high|cajon high|cal burke high|calabasas high|calaveras county rop|calaveras county special education|calaveras high|calaveras hills|calaveras river academy|calaveras unified alternative sierra hills education center|calero high|calexico community|calexico high|calico continuation high|california academy of mathematics and science|california academy of sports science|california academy of sports science fresno|california aerospace academy|california charter academy|california charter academy affiliate programs|california charter academy of orange county|california charter academy of oro grande|california city high|california college career technical education center|california heritage youthbuild academy ii|california high|california hope charter academy|california innovative career academy|california military institute|california montessori project|california online public schools central coast|california online public schools central valley|california online public schools monterey bay|california online public schools north bay|california online public schools northern california|california online public schools southern california|california pacific charter los angeles|california pacific charter san diego|california pacific charter school north central california|california pacific charter school of central california|california pacific charter school of kern|california pacific charter school of san diego|california pacific charter school of san francisco bay|california pacific charter schools newcastle|california pacific charter sonoma|california prep sutter 8 12|california republic leadership academy orange county|california school for deaf fremont|california school for deaf riverside|california school of arts san gabriel valley|california steam|california steam san bernardino|california steam santa barbara|california steam sonoma|california vanguard academy fresno|california virtual academy at fresno|california virtual academy at kings|california virtual academy at maricopa|california virtual academy at sutter|california virtual academy jamestown|california virtual academy kern|california virtual academy los angeles|california virtual academy san diego|california virtual academy san joaquin|california virtual academy san mateo|california virtual academy sonoma|california youth outreach academy|calipatria high|calistoga junior senior high|calla high|calvine high|camarillo academy of progressive education|cambria community day|cambrian community|cambridge high|cambridge virtual academy|camden community day|camelot high|camille creek community|camino nuevo charter high|camino nuevo high 2|camino real community partnership academy|camino segundo|camp 15|camp connell community day|camp glenwood|campbell high community day|campolindo high|canoga park senior high|canyon crest academy|canyon high|canyon hills high|canyon oaks high|canyon oaks youth center|canyon ridge high|canyon springs high|canyon view high|capistrano union high|capistrano valley high|capital city independent study|capital college career academy|capital community day|captain john continuation high|capuchino high|career education center|career pathways to success community|career technical education charter|carle high|carlmont high|carlsbad high|carlsbad seaside academy|carlsbad village academy|carmel high|carmel valley high|carpe diem high|carpinteria senior high|carr lake community day|carson creek high|carson creek jr sr high|carson senior high|carter g woodson public charter|caruthers high|caruthers union high alternative education|casa floral|casa grande high|casa roble fundamental high|casa viva continuation high|cascade community day|cascade high|castaic high|casterlin high|castle park senior high|castle rock|castlemont high|castro valley high|castro valley virtual academy|catch prep charter high inc|cathedral city high|cato ii school of reason|cato school of reason|cbk charter|cccoe special education programs|cds bishop high|cedar continuation high|ceiba college preparatory academy|centennial continuation high|centennial high|centennial independent study|centennial vista high|center city high|center for advanced research and technology|center for alternative learning|center for excellence in education|center for independent study|center for learning and educational success|center high|centerville high|centinela valley independent study|central academy of arts and technology|central bay high|central city value|central coast high|central coast new tech high|central community|central county special education programs|central east high|central high|central independent studies|central juvenile hall|central juvenile hall boys|central juvenile hall coed|central online home|central orange county cte partnership|central sierra rop|central unified alternative opportunity|central union high|central valley high|century academy|century high|century high an integrated global studies academy|ceres alternative education|ceres high|ceres special education|cerritos high|cesar chavez community|cesar chavez continuation high|cesar chavez high|chaffey community day|chaffey district online high|chaffey high|challenge charter high|chalone high|champs charter hs of arts multimedia performing|channel islands high|chaparral high|chapman lyceum community day|charles leroy lowman special education and career transition center|charter alternatives academy|charter oak alternative education|charter oak high|charter transitional reporting educational center|chatsworth charter high|chautauqua high|chavez collegiate high|chawanakee academy|chawanakee academy charter|chawanakee culinary arts institute|chesnut high|chester junior senior high|cheviot hills continuation|chico green|chico high|chino high|chino hills high|chino unified alternative educ|chino valley learning academy|choice 2000 on line|chowchilla union high|christa mcauliffe middle|christopher high|chula vista learning community charter|chula vista senior high|cic program|circle of independent learning|circle y placement cdc|cis academy|citrus high|citrus hill high|citrus springs charter|citrus valley high|city arts leadership academy|city heights preparatory charter|city high|city honors international preparatory high|city of angels|civicorps corpsmember academy|civitas school of leadership|clair w burgener academy|clairemont high|claremont high|clarksville charter|classical academy high|clawson senior high|clayton valley charter high|clear lake high|clear passage educational center|clearlake community|clearlake creativity|clover valley high|cloverdale high|clovis community day secondary|clovis east high|clovis high|clovis north high|clovis online charter|clovis south high|clovis unified alternative education|clovis west high|coachella valley high|coalinga high|coast county|coast high|coast union high|coastal academy charter|coastal buttes academy|coastline rop|cobalt institute of math and science|cold springs high|cold stream alternative|colegio new city|coleville high|colfax high|colinas middle school for alternative study|coliseum college prep academy|college and career academy|college and career advantage|college and career preparatory academy|college bridge academy|college park high|college prep high|college preparatory and architecture academy|college preparatory architecture academy|college view|colony basic skills alternative high|colony high|colston elementary and high sc|colton high|colton redlands yucaipa rop|columbus high|colusa alternative high|colusa alternative home|colusa county special education|colusa high|come back butte charter|come back charter|communication and technology at diego rivera learning complex|communitas charter high|community|community career academy|community collaborative charter|community day|community day alternative education special education|community harvest charter|community high|community middle college|community school independent alternative education|community school programs|community schools central|community schools east|community schools north|community schools south|community services high|compass charter school of yolo|compass charter schools of fresno|compass charter schools of los angeles|compass charter schools of san diego|compton academy of technology and innovation high|compton community day high|compton early college high|compton high|compton unified alternative opportunity|compton unified rop|compton virtual academy|computer science virtual academy|concord high|condor high|conejo valley high|confluence continuation high|connecting waters charter|connecting waters charter east bay|connecting waters charter school central valley|connections visual and performing arts academy|connexions academy|conservation corps of long beach gateway cities charter|conservatory of vocal instrumental arts high|continuation 2|contra costa county rop|contra costa school of performing arts|contract independent study|contreras high|contreras learning center academic leadership community|contreras learning center los angeles school of global studies|contreras learning center school of social justice|cooper opportunity high|copper cove high|corcoran academy|corcoran high|corcoran unified community|cordova high|core butte charter|core charter|core learning academy at conley caraballo high|core placer charter|corning center alternative learning|corning independent study|corning union high|corona del mar high|corona high|corona norco alternative|corona norco special|corona vista high|coronado academy community day|coronado high|coronado pathways charter|cortez hill academy|costa mesa high|costanoa career prep continuation high|cosumnes oaks high|cottage high pregnant|cottonwood|cottonwood community day|coulterville high|country high|countryside community day|county community|covina high|covina valley learning options academy|crawford champs|crawford high|crawford idea|crawford law and business|crawford senior high|creative connections arts academy|creative options for positive education|credence high|credo high|creekside community day|creekside high|crenshaw community day center|crenshaw science technology engineering math and medicine magnet|crescent valley public charter|crescent valley public charter ii|crescent view charter high|crescent view south charter|crescent view south ii|crescent view west public charter|crescenta valley high|crest community day|crittenton placement cdc|cross cultural enviromental leadership academy|crossroads academy|crossroads alternative education center|crossroads charter academy|crossroads community day|crossroads high|crossroads trade tech charter|crosswalk higher education learning pathways|crown ridge academy|culver city community day|culver city high|culver city independent study|culver city unified school district iacademy|culver park high|cupertino high|cutler orosi community day|cuyama valley high|cypress grove charter high for arts and sciences|cypress high|da vinci charter academy|da vinci communications|da vinci connect|da vinci design|da vinci rise high|da vinci science|daily high|dan avenue education center community day|dan jacobs|dan m issacs avalon high|dana hills high|daniel pearl journalism communications magnet|dario cassina high|davis school for independent study|davis senior high|day center community|de anza high|de witt anderson courts related|de witt nelson high|death valley high academy|deep creek academy|deer valley high|deforest hamilton|dehesa charter|del amigo high|del campo high|del lago academy campus of applied science|del mar high|del norte community|del norte county community|del norte county rop|del norte high|del oro high|del puerto high|del rey continuation|del sol high|del valle continuation high|delano high|delhi high|delta academy for performing arts|delta center|delta charter|delta charter online|delta continuation high|delta high|delta keys charter|delta launch charter|delta secondary academy|delta vista high|denair charter academy|denair high|dependent|desert hot springs high|desert junior senior high|desert learning academy|desert mirage high|desert mountain community|desert oasis high|desert pathways|desert sands a t l a s|desert sands charter|desert valley high|desert winds continuation high|design high|design science middle college high|design tech high|destiny community day|dewey academy high|dewolf continuation high|dewolf west high|diablo community day|diamond bar high|diamond continuation high|diamond mountain charter high|diamond ranch high|diamond technology institute|diamond valley independent study|diane s leichman career preparatory and transition center|dickens high|diego hills central public charter|diego hills charter|diego rivera learning complex green design steam academy|diego springs academy|diego valley charter|diego valley east public charter|dimensions collaborative|dinuba high|discovery charter|discovery charter preparatory 2|discovery high|discovery secondary|district office programs|district special education|divide high|division of unaccompanied children s services|dixon community day|dixon high|dixon unified alter educ|dolores huerta high|don antonio lugo high|don pedro community day|don pedro high|dorothy gibson county high|dorothy v johnson community day|dos palos high|dos palos joint union high|dos pueblos charger academy|dos pueblos senior high|dougherty valley high|dover bridge to success|downey district programs|downey high|downey unified virtual academy at lynn l pace education center|downieville junior senior high|downtown business high|downtown college preparatory|downtown high|downtown oakland science academy|dozier libbey medical high|dr bob forinash community day|dr doug sears learning center|dr george j mckenna iii middle college high|dr john h milor high continuation|dr maya angelou community high|dr richard a vladovic harbor teacher preparation academy|dr tj owens gilroy early college academy|duane e furman independent study|duarte high|dublin high|dublin unified transition program|duncan russell community day|duncan russell continuation|dunsmuir high|dunsmuir joint union high community day|durham high|e3 civic high|eagle canyon high|eagle creek|eagle creek community day|eagle independent study|eagle rock high|eagle summit charter|eagle summit community day|eagle tree continuation|eagle view high|eagles peak charter|earl f johnson high|earle jamieson educational options|earle jamieson high|early college academy la trade tech college|early college high|east bakersfield high|east bay arts high|east bay innovation academy|east bay regional occupation center agency|east county academy of learning|east gate community day|east high|east hills academy|east los angeles county community|east los angeles renaissance academy at esteban e torres high no 2|east nicolaus high|east oakland community high|east oakland leadership academy high|east oakland school of arts|east palo alto academy|east palo alto high|east region community|east region community day|east region community school of greater el cajon|east region community school of greater la mesa|east region court|east side high independent study|east stanislaus high|east union high|east valley community|east valley senior high|east village middle college high|eastern alpine academy a california opportunity|eastern community day|eastern county preparatory academy|eastern sierra academy|eastlake high|easton community day|easton continuation high|eastside continuation high|eastside high|ecademy charter at crane|ed donaldson education center|eden area rop|edgar center|edge|edge academy|edgewood high|edison high|ednovate brio college prep|ednovate east college prep|ednovate encore arts and media college prep|ednovate esperanza college prep|ednovate legacy college prep|ednovate oc college prep|ednovate south la college prep|ednovate usc hybrid high college prep|education corps|educational outreach academy|educational partnership high|educational resource center at garey village community day|educational training center|eduhsd community day|edutrain|edward c merlo institute of environmental studies|edward p duplex|edward r roybal learning center|eel river community|eisenhower high|el cajon valley high|el camino fundamental high|el camino high|el camino high continuation|el camino real charter high|el camino real continuation high|el capitan high|el centro community|el centro jr sr high|el centro junior senior high|el cerrito high|el diamante high|el dorado county community|el dorado high|el modena high|el molino high|el monte high|el monte union high community day|el paseo alternative learning center|el portal high yr|el puente|el puente high|el puente north|el puente south|el rancho alternative education center|el rancho high|el rancho verde high|el segundo high|el sereno alternative education|el tejon continuation high|el toro high|eleanor roosevelt community learning center|eleanor roosevelt high|elevated digital learning academy|elinor lincoln hickey jr sr high|elite academic academy lucerne|elite academic academy mountain empire|elite academy|elite public|elizabeth learning center|elk creek|elk creek high|elk grove charter academy|elk grove community day|elk grove high|ella barkley high|ellen ochoa prep academy|ellington high|ellis high|elm high|elsie allen high|elsinore high|elsinore special education|emerald high|emery secondary|empire springs charter|empower generations|encina high|encinal high|encinal junior senior high|encore high for arts riverside|encore jr sr high for performing and visual arts|endeavor alternative|endeavor charter|endeavor community day|engineering and technology academy at esteban e torres high no 3|enid prine high|enterprise alternative|enterprise high|enterprise plus|enterprise secondary|entrepreneur high|entrepreneur high fontana|environmental and social policy magnet|environmental charter high gardena|environmental charter high lawndale|epic california academy|epic educational centers|equitas collegiate high|eric birch high|erma duncan polytechnical high|ernest kimme charter academy|ernest p willenberg special education center|ernest righetti high|ernest s mcbride sr high|escalon charter academy|escalon high|escalon independent study center|escondido charter high|escondido community day|escondido high|escuela popular accelerated family learning|escuela popular center for training and careers family learning|esl skill center|esparto high|esperanza education center|esperanza high|esperanza jr sr high|estancia high|esteban torres east la performing arts magnet|esther huff|estrellita continuation high|etiwanda high|etna union high|eugene a obregon|eunice sato academy of math science|eureka community|eureka dunes high|eureka secondary community day|eureka senior high|evening high|everest public high|everett alvarez high|evergreen continuation|evergreen high|evergreen institute of excellence|evergreen valley high|excel academy charter|excel academy collegiate sports health science preparatory high|excel academy oc|excel high|excelsior charter|excelsior charter school corona norco|executive preparatory academy of finance|exeter community day|exeter independent study|exeter union high|fair oaks community|fair view high|fairfax senior high|fairfield high|fairvalley high|fall river community day|fall river jt unified alter ed|fall river junior senior high|fallbrook high|fame public charter|family first charter|family partnership charter|far east county programs|far west|farber school of credit attainment|farber school of independent studies and online|farmersville high|farmersville independent study|farragut academy|feather river academy|feather river charter|felicitas and gonzalo mendez high|fernando pullum performing arts high|fernando r ledesma continuation high|ferndale high|fifth avenue academy|fillmore senior high|firebaugh community day|firebaugh high|firestone community day center|five keys adult|five keys charter|five keys independence hs|florence e rata|florin high|floyd a schelby|floyd i marchus|folsom cordova unified alternative educ|folsom high|folsom high prairie city|folsom lake high|fontana a b miller high|fontana alternative learning center|fontana high|fontana unified alternative education|fontana unified community day|foothill alternative high|foothill community day|foothill high|foothill plus|foothill technology high|foothills|foothills high|forest charter|foresthill high|fort bragg community|fort bragg high|fortuna union high|fortune|forty niner rop|foshay learning center|foundations academy|foundry|foundry community day|fountain valley high|fowler academy community day|fowler academy continuation|fowler academy independent study|fowler high|francisco bravo medical magnet high|frank lanterman|franklin high|frazier high|frazier mountain high|fred c beyer high|frederick douglass academy high|freedom academy of imperial valley|freedom education center|freedom high|freedom home|fremont academy of engineering and design|fremont federation|fremont high|fremont union alternative|fremont union alternative education|fresno academy for civic and entrepreneurial leadership|fresno county special education|fresno high|fresno prep academy|fresno rop|frida kahlo high|frontier high|fullerton union high|fulton|furman high|furman west|fusion charter|future bound independent study secondary|future is now preparatory|futures high|gabrielino high|gahr high|galileo academy of science and technology|galt community|galt high|ganesha high|garden grove high|gardena senior high|garey high|garfield center|garfield high|gateway|gateway center|gateway college and career academy|gateway community|gateway community day|gateway educational options|gateway high|gateway middle|gateway of sonoma|gateway to college|gateway to college academy|gateway to college early college high|gateway to college high at laney college|gateway west community day|gene drevno community day|genesis high|george and evelyn stein continuation|george s patton continuation|george washington carver school of arts and science|george washington preparatory high|gerboth high|geyserville educational park high|geyserville new tech academy|gilbert high|gilbert west high|gilroy community day|gilroy high|girls academic leadership academy dr michelle king school for sci tech eng and math|glacier high charter|glen a wilson high|glen paul|glen view high|glenbrook academy|glendale high|glendora high|glendora unified alternative education|glenn county juvenile court|glenn county opportunity|glenn county rop|glenn county special education|global youth charter|gold ridge educational center|gold rush home study charter|gold strike high|golden eagle charter|golden gate community|golden hills alternative high|golden lakes charter|golden lakes charter school at la grange|golden plains community day|golden ridge|golden sierra junior senior high|golden state valley academy|golden state virtual academy|golden valley charter|golden valley high|golden valley secondary community day|golden valley virtual charter|golden west high|gompers high|gompers preparatory academy|gonzales camp|gonzales david camp|gonzales high|goodwill high|goodwill independent study|goodwill success program|gordon kiefer independent study|gorman learning center|gorman learning center san bernardino santa clarita|gould educational center|grace high|grace m davis high|granada high|granada hills charter|grand terrace high at ray abril jr educational complex|granite bay high|granite hills high|granite mountain charter|granite peak charter|grant school to career institute|grant senior high|grant union high|grasp independent study|great basin high|great oak high|greater sacramento urban league charter|greater san diego academy|green valley high|greenfield community day|greenfield high|greenville high|greenwood academy|gridley high|griffin academy high|grizzly challenge charter|grossmont high|grossmont middle college high|grossmont union high special education program|grove|grover cleveland charter high|guajome learning centers|guajome park academy charter|guidance charter|gundacker community day|gunderson high|gunderson plus|gustine community day|gustine high|hacienda la puente unified alternative|half moon bay high|hallmark academy|hallmark charter|hamilton|hamilton high|hamilton k 12|hanford community day|hanford high|hanford night|hanford online charter|hanford west high|happy camp community day|happy camp high|harbor high|harbor springs charter|harbor teacher preparation academy|harmon|harmony magnet academy|harold mcalister high|harriet tubman high|harris newmark continuation|harry p b carden|hart ransom charter|hart rop|harvest high|hawthorne high|hawthorne math and science academy|hayfork high|hayward high|hayward newhaven rop roc|hayward twin oaks montessori|hayward unified alternative education|hbuhsd community day|healdsburg high|health careers academy|health sciences high and middle college|hearthstone|heartland charter|heartland high|heartwood charter|hector g godinez|helen bernstein high|helix high|hemet academy for applied academics and technology|hemet educational learning center|hemet high|henry david thoreau continuation|henry high|henry j kaiser high|henry m gunn high|herbert hoover high|hercules high|heritage cccoe special education programs|heritage family academy|heritage high|heritage peak charter|heritage valley independent study|herlong high|hesperia community day|hesperia high|hesperia unified alternative educ|high at moorpark college|high desert|high desert academy|high desert academy of applied arts and sciences|high desert community day|high desert juvenile detention and assessment center|high desert premier academy|high tech high|high tech high bayshore|high tech high chula vista|high tech high international|high tech high media arts|high tech high mesa|high tech high north county|high tech la|highland high|highland park continuation|highlands community charter|highlands high|hilda l solis learning academy school of technology business and education|hillcrest|hillcrest at youth services center|hillcrest high|hillsdale high|hillside academy|hillside high|hillside junior senior high|hilltop high|hilltop senior high|hillview high|hilmar continuation high|hilmar high|hiram w johnson high|hoffer special education|hogan high|holden ranch|hollister high|hollywood senior high|holton camp|holton high|holtville high|home and hospital|home and independent study|home hosp transition support|home independent study|home instruction|home school santa barbara secondary|home teaching|homestead high|hometech charter|honey run academy secondary|hoopa community|hoopa valley high|hoover continuation|hoover high|hope|hope academy charter|hope region community|hope region community day|hope region court|horace mann ucla community|horizon|horizon charter|horizon continuation high|horizon high|horizons|horizons community day|horizons high|horizons school independent study|hospital and homebound|hueneme high|hughson high|humanitas academy of art and technology at esteban e torres high no 4|humanitas art school at roosevelt high|humanities and arts academy of los angeles|humboldt bay high|humboldt county community|humboldt county court|humboldt county office of education court|humboldt county office of education juvenile hall court|humboldt county rop|humboldt virtual academy|hume lake charter|huntington beach high|huntington high|huntington park senior high|icef view park preparatory high|idea center|idyllwild charter high|iftin university prep high|ilead agua dulce|ilead flex charter|ilead hybrid|ilead online charter|impact academy of arts technology|imperial ave holbrook high|imperial avenue|imperial county juvenile hall community|imperial county special education|imperial high|imperial pathways charter|imperial valley rop|independence|independence charter academy|independence continuation|independence continuation high|independence high|independent learning center|independent learning centers|independent learning ctr|independent studies|independent study|independent study center|independent study program|independent study sojourner truth|inderkum high|indian hills continuation high|indian springs continuation|indian springs high|indian valley high|indio high|ingenium wings independent study compton|ingenuity charter|inglewood continuation high|inglewood high|inglewood unified community day|inland empire springs charter|inland online academy|innovations academy|insight los angeles|insight san diego|insight san joaquin|insight school of california|insight school of california north bay|insights high|inspire|inspire charter|inspire destiny academy charter|inspire school of arts and sciences|institute of business management and law charter|intellectual virtues academy|intermountain academy of learning|intermountain high|international high of science technology engineering arts and mathematics|international polytechnic high|international studies academy|international studies learning center at legacy high complex|invictus academy of richmond|inyo county alternative opportunity|inyo county rop|iovine and young center|iovine and young center inglewood|ipakanni early college charter|iq academy california los angeles|irvine adult transition programs|irvine high|irvine unified other special programs|irvington high|island high|ivy high|ivytech charter|j c montgomery|j everett barr court|j p western charter high|jack b clarke high|jack london community day|jack london continuation|james a garfield senior high|james a wieden high|james c enochs high|james j mcbride special education center|james lick high|james logan high|james monroe high|jamison high|jan work community|jane addams continuation|jane frederick high|jarvis camp|jcs cedar cove|jcs manzanita|jcs pine hills|jcs pine valley|jean hayman center|jefferson high|jenny lind high|jesse b fremont community day|jesse m bethel high|jessie baker|jessie benton fremont community day|jessie owens community day|jewel city community day|jill kinmont boothe|joaquin miller career and transition center|johanna boss high|johanna echols hansen high|john a rowland high|john adams academy el dorado hills|john adams academy lincoln|john adams academy roseville|john b allard|john c fremont senior high|john c kimball high|john f cruikshank jr|john f kennedy high|john f kennedy middle college high|john finney high|john h francis polytechnic|john h glenn high|john h pitman high|john henry high|john hope continuation|john j cairns continuation|john marshall senior high|john muir charter|john muir high|john muir virtual career academy|john r wooden high|john swett high|john vierra high|john w north high|johnson opportunity high|joplin high|jordan high|jordan new technology high|jordan school for equity|joseph a gregori high|joseph pomeroy widney career preparatory and transition center|juan bautista de anza|juan bautista de anza charter|juan rodriguez cabrillo high|julian charter|julian high|juniper ridge virtual academy charter|jurupa hills high|jurupa valley high|justin garza high|juvenile county|juvenile court|juvenile court community|juvenile court school la posad|juvenile court school santa maria|juvenile hall|juvenile hall bar o|juvenile hall community|juvenile hall complex|juvenile hall dan jacobs|juvenile hall nielson|juvenile restitution project|juvenilehall community|kairos public|kaplan academy of southern california|kappa continuation high|katella high|kathleen macdonald high|kaweah high|kdol t v|kearny college connections|kearny digital media design|kearny eng innov design|kearny school of biomedical science and technology|kearny senior high|keema school for independent study|keith b bright high|keith mccarthy academy|kelseyville community day|kelseyville high|kelseyville learning academy|kerman community day|kerman high|kerman unified alternative education|kerman unified online|kermit koontz education complex|kern county community|kern county community learning center|kern county juvenile court|kern county rop|kern county special education|kern high roc|kern valley high|kern workforce 2000 academy|keyes to learning charter|kilpatrick|king city community day|king city high|king drew medical magnet high|king educational center|kings canyon continuation|kings canyon online|kings county community|kings county cyesis|kings county rop|kings county special education|kings lake education center|kings river high|kings valley academy|kings valley academy ii|kingsburg high|kingsburg independent study high|kingsburg jt alternative education|kinney high|kipp esperanza high|kipp king collegiate high|kipp navigate college prep|kipp san francisco college preparatory|kipp san jose collegiate|kipp stockton|kirby center|kirby dorothy camp|kirk douglas continuation|kisling center|kitty hawk|klamath river early college of redwoods|konocti education center|l a county high for arts|la canada continuation|la canada high|la costa canyon high|la cuesta continuation high|la entrada continuation high|la familia continuation high|la habra high|la jolla high|la mirada high|la paloma high|la puente high|la puente valley rop|la quinta high|la serna high|la sierra high|la sierra special education|la vida charter|la vista center|la vista continuation high|la vista high|lafayette opportunity|laguna beach high|laguna creek high|laguna high|laguna hills high|laguna nueva|lake balboa college preparatory magnet k 12|lake county rop|lake view charter|lakeport alternative|lakeport community day|lakeside community day|lakeside high|lakeview leadership academy|lakewood high|lancaster high|larchmont charter|las banderas academy|las brisas high|las flores high|las flores home education independent study academy|las lomas high|las plumas high|lassen community day|lassen county special education|lassen high|lassen rop|lathrop hall girls|lathrop high|latino college preparatory academy|latitude 37 8 high|laton community day|laton high|laton online academy|laton unified alternative education|launch virtual academy|laura may stewart performance|laurel high|laurel preparatory academy|laurel ruff transition|laurel tree charter|lawndale high|laytonville community day|laytonville continuation high|laytonville high|le grand high|le grand union high alter ed|leadership high|leadership in entertainment and media arts|leadership military academy|leadership military academy indio|leadership preparatory high|leadership public schools campbell|leadership public schools hayward|leadership public schools richmond|leadership public schools san jose|leadership public schools stockton|leadership public service virtual academy|learning choice academy|learning choice academy chula vista|learning choice academy east county|learning for life charter|learning post academy|learning with a purpose|learning works|lee v pollard high|lee vining community day|lee vining high|leffingwell high|legacy charter high|legacy high|legacy magnet academy|leggett valley high|leggett valley unified alter ed|leigh high|leland high|leland plus|lemoore high|lemoore middle college high|lemoore online college preparatory high|lennox mathematics science and technology academy|leonardo davinci high|leroy greene academy|leuzinger high|lewis|lewis and clark community charter|lewis opportunity|liberty alternative|liberty charter|liberty family academy|liberty high|liberty ranch high|liberty springs charter|life academy|life learning academy charter|lifeline education charter|lighthouse community charter high|lighthouse community day|lincoln|lincoln community|lincoln community day|lincoln community day 7 12|lincoln high|lincoln high continuation|lincoln north high|lincoln plus high|lincoln senior high|linda esperanza marquez high a huntington park institute of applied medicine|linda esperanza marquez high b libra academy|linda esperanza marquez high c school of social justice|linda verde|linden continuation high|linden high|linden unified community day|lindhurst high|lindsay community day|lindsay senior high|literacy first charter|littlerock high|live oak alternative|live oak high|live oak special education cen|livermore high|livermore valley charter preparatory high|livingston high|lloyd hance community|loara high|loconoma valley high|lodestar a lighthouse community charter public|lodi high|log cabin ranch|logan memorial educational campus|loma alta|loma vista|loma vista charter|lompoc high|lone pine high|long barn high|long beach community day cente|long beach unified alternative education|long beach unified school district rop|long valley|lopez continuation high|lorin griset academy|los alamitos high|los altos high|los amigos continuation high|los amigos high|los angeles academy of arts and enterprise|los angeles big picture high|los angeles center for enriched studies|los angeles college prep academy|los angeles county juvenile hall community|los angeles county online high|los angeles county rop|los angeles county special education|los angeles education corps charter|los angeles educational achievement partnership|los angeles high college incentive program|los angeles high of arts|los angeles leadership academy|los angeles senior high|los angeles teacher preparatory academy|los angeles unified alternative education|los banos community day|los banos high|los gatos high|los gatos saratoga alternative|los gatos saratoga alternative educ|los molinos high|los olivos charter|los osos high|los padrinos juvenile hall|los padrinos north|los padrinos south|los pinos high|los robles high|lou dantzler preparatory charter high|louise m lombard special education|lovell high|lowell high|lowell middle|lower lake high|loyalton high|lps college park|lps oakland r d campus|lubeles academy|lucerne valley career academy|lucerne valley high|lucia mar independent study center|luis valdez leadership academy|luther burbank high|lyle egan high|lynbrook high|lynwood alternative|lynwood high|lynwood learning academy|lynwood opportunity|lynwood unified alternative education|lyon|maac community charter|macgregor high|maclaren children s center|macsa academica calmecac|macsa el portal leadership academy|mad river high|madera county opportunity|madera high|madera south high|madera unified adult transition program|madison community high|madison high|madison park academy 6 12|madrone high|madrone high continuation|magnolia high|magnolia independent learning center|magnolia park|magnolia science academy|magnolia science academy 2|magnolia science academy 3|magnolia science academy 4|magnolia science academy 5|magnolia science academy san diego 2|magnolia science academy santa ana|mahogany community day high|maidu high independent study|maidu virtual charter academy|maine prairie high|major general raymond murray high|making waves academy|malaga cove school success learning center|malibu high|mammoth high|mammoth olympic academy for academic excellence|mandela high|manteca high|manual arts senior high|manuel dominguez high|maple high|mar vista continuation opportunity high indep|mar vista senior high|marc community day|marc high|marce becerra academy|march mountain high|march valley|marco antonio firebaugh high|marconi learning academy|marconi technical center|margaret j kemp|margaret kemp girls camp|marguerite mcbride|maria carrillo high|maricopa community day|maricopa high|marie c romero high|marie l hare high|marin county juvenile court|marin county rop|marin county special education|marin oaks high|marin s community|marin school of arts and technology|marina high|marina la via continuation|mariposa county high|mariposa county independent learning|mariposa opportunity|mark keppel high|mark twain academies|mark twain adult transition program|mark twain high|mark twain special center|marlton|marshall|marshall high|martin luther king high|martin luther king jr high|martinez high|martinez unified alter educ|mary b perry high|mary bird|mary bird secondary community day|mary street|marysville charter academy for arts|marysville community day|marysville high|masada placement cdc|math and science college preparatory|math science technology magnet academy at roosevelt high|mather community day|matilda torres high|matrix for success academy|mattie academy|mattole triple junction high|mattole valley charter|maxwell sr high|mayfair high|maywood academy high|maywood center for enriched studies|mcateer high|mccandless high|mcclellan high|mcclellan jr sr community day|mccloud high|mcclymonds high|mcclymonds senior high|mcfarland high early college|mcfarland independent|mcgowan high|mckinleyville high|mclane continuation|mclane high|mclaren park high|mcnair camp|media art academy at centinela|media college preparatory|mendenhall camp|mendenhall william camp|mendocino alternative|mendocino alternative learning center|mendocino community day|mendocino county community|mendocino high|mendocino sunrise high|mendota community day|mendota continuation high|mendota high|menlo atherton high|meraki high|merced county juvenile court|merced county special education|merced high|merced high east|merced scholars charter|merit academy|merkley youth academy|merrill f west high|merritt middle college high|mervyn m dymally high|mesa high|mesa intermediate|mesa region court|mesa verde high|mesquite continuation high|met|method schools high|method schools la|methodschools|metro central region community|metro east region community|metro region community|metro region community day|metro region court|metro south region community|metropolitan arts technology high|metropolitan continuation|metwest high|mewah mountain high|mhusd community day|mid valley high|middle college academy|middle college high|middletown community day|middletown high|midrose high|midtown|midtown community|midway high|miguel leonis continuation|miles p richmond|miles w culwell community day|millennium charter|millennium charter high|millennium high alternative|miller camp|miller fred c camp|millikan high|mills high|milpitas community day|milpitas high|milpitas independent study|milpitas middle college high|minarets charter high|minarets high|mira costa high|mira loma camp|mira loma high|mira mesa high|mira monte high|miraleste high|miramonte high|mission academy|mission bay high|mission continuation|mission early college high|mission high|mission hills high|mission oak high|mission san jose high|mission trails rop|mission valley continuation high|mission valley rocp|mission viejo high|mission view high|mission view public|mission view virtual academy|mission vista academy|mission vista high|mit academy|moccasin community day|modesto city alternative education opp|modesto high|modesto virtual academy|modoc charter|modoc county juvenile court|modoc county rop|modoc county special education|modoc high|moffett high|mojave high|mojave jr sr high|mojave river academy|mojave river academy gold canyon|mojave river academy marble city|mojave river academy national trails|mojave river academy oro grande|mojave river academy rockview park|mojave river academy route 66|mojave river academy silver mountain|mokelumne high|monache high|monarch|monarch academy|monarch river academy|moneta continuation|mono county rop|monroe high|monrovia high|monrovia unified alternative education|monta vista high|montclair high|monte vista|monte vista high|monte vista independent study|montebello community day|montebello high|montecito high|monterey continuation|monterey county home charter|monterey county special education|monterey high|monterey peninsula unified alter ed|monterey peninsula unified school district community day|monterey trail high|montgomery high|montgomery senior high|monument alternative continuation|monument peak high|moorpark high|moreno high|moreno valley bridge academy|moreno valley community learning center|moreno valley high|moreno valley online academy|moreno valley special education|morgan jr sr high|morningside high|morro bay high|morse high|mosaica online academy of southern california|moses rodgers virtual learning center|mother lode charter|motivated youth academy|mount miguel early college high|mount shasta high|mount toro high|mountain empire applied sciences and technology academy|mountain empire high|mountain heights academy|mountain high|mountain house high|mountain lakes high|mountain meadow high|mountain oaks|mountain oaks high|mountain park|mountain peak charter|mountain region court|mountain valley academy|mountain valley community day|mountain view|mountain view continuation high|mountain view high|mountain view los altos community day|mountain vista high|mountainside middle college high|mt bullion youth conservation camp|mt burney special education center|mt carmel high|mt diablo high|mt eden high|mt everest academy|mt lassen charter|mt lassic high|mt lukens continuation|mt madonna high|mt mckinley|mt olive innovation and technology high|mt pleasant high|mt sac early college academy at west covina|mt san jacinto high|mt signal virtual academy|mt tallac high|mt tehama community|mt whitney high|mueller charter|multhomah gifted magnet|munz camp|munz john camp|muriel wright residential center|murrieta canyon academy|murrieta mesa high|murrieta options academy|murrieta valley high|n a chaderjian high|nagazyna high|napa county community|napa county rop|napa county special education|napa high|napa state hospital programs|napa valley alternative education|napa valley independent studies|nathaniel narbonne senior high|nathaniel s colley sr high|national university academy|national university academy armona|national university academy orange center|national university academy robla|natividad boys ranch|natomas charter|natomas high|natomas pacific pathways prep|natural high|nava college preparatory academy|needles community day|needles high|needles unified alternative education|neighborhood alternatives cent|nelles high|nevada county academy of learning|nevada county academy of learning high|nevada union high|new day academy|new day academy shasta|new designs charter|new designs charter school watts|new haven academy|new haven community day|new heights academy|new hope charter|new horizon|new horizon high|new horizons|new jerusalem online|new millennium institute of education charter|new millennium secondary|new open world academy k 12|new opportunities charter|new pacific charter roseville|new school community day|new technology high|new valley continuation high|new village girls academy|new vision high|new west charter|newark independent study|newark memorial high|newark opportunity|newbury park high|newcastle virtual learning academy|newcomer high|newcomer s program|newman crows landing independent study|newport harbor high|nexus academy|nexus learning community|nia educational charter|nidorf sytf barry j|nipomo high|nogales high|norcal trade and tech|norco high|norco vista high|nordhoff high|norte vista high|norte vista special education|north area community|north campus continuation|north campus high|north coast alternative high|north coast continuation high|north coastal consortium|north community|north county community|north county regional occupational program|north county trade tech high|north high|north hollywood senior high|north kern vocational training center|north marysville continuation high|north monterey county center for independent study|north monterey county high|north orange county rop|north park continuation high|north point academy|north region community|north region community day|north region community school of greater escondido|north region community school of greater oceanside|north region community school of greater san marcos|north region court|north salinas high|north star academy|north tahoe high|north valley high|north valley military institute college preparatory academy|northcoast charter|northcoast preparatory and performing arts academy|northern california poly technical academy|northern humboldt community day|northern light charter|northern summit academy shasta|northern united humboldt charter|northern united siskiyou charter|northgate high|northridge academy high|northstar high academy|northview high|northwest day|northwest prep charter|northwood high|norton science and language academy|norwalk high|norwalk la mirada unif alter educ|nova academy coachella|nova academy early college high|nova academy oc|nova education center|nova high|nova meridian academy|novato high|noyo high|nu tech high|nueva continuation high|nueva vida|nueva vision academy charter|nueva vista continuation high|nueva vista high|nuevo leon high|nuview bridge early college high|o connell high|o farrell charter|oak bridge academy|oak glen high|oak glen special education|oak grove high|oak grove preparatory academy|oak hills academy|oak hills high|oak knoll alternative|oak park high|oak park independent|oak ridge high|oak view continuation high|oak view high|oak view high education center|oakdale|oakdale charter|oakdale high|oakdale home study charter|oakdale jt un high alternative|oakendell community|oakland aviation high|oakland charter high|oakland high|oakland international high|oakland military institute college preparatory academy|oakland school for arts|oakland special programs cyes|oakland technical high|oakland unity high|oakmont high|oakview high|oasis charter academy|oasis community day|oasis continuation high|oasis high|ocasa college prep|occs chep pchs|ocean grove charter|ocean view high|oceana high|oceanside high|oceanside school of business and technology|oceanside unified school district adult transition program|ocsa|odyssey continuation|odyssey stem academy|olive grove charter buellton|olive grove charter lompoc|olive grove charter orcutt santa maria|olive grove charter santa barbara|olympian high|olympic high|omega continuation high|omochumnes high|one charter|one step up charter academy|onizuka camp|online academy sonoma county|ontario high|open door charter|open valley independent study|opportunities for learning baldwin park|opportunities for learning baldwin park ii|opportunities for learning capistrano|opportunities for learning duarte|opportunities for learning fresno|opportunities for learning hacienda la puente|opportunities for learning hermosa beach|opportunities for learning ridgecrest|opportunities for learning william s hart|opportunities unlimited charter high|opportunity|opportunity academy|opportunity program|opportunity youth academy|optimist charter|optimist placement community day center|options for youth acton|options for youth burbank charter|options for youth charter mt shasta|options for youth duarte inc|options for youth hermosa beach inc|options for youth long beach charter|options for youth san bernardino|options for youth san gabriel|options for youth san juan|options for youth upland|options for youth victor valley charter|options middle college high|orange coast middle college high|orange county classical academy|orange county conservation corps charter|orange county prep a navigator|orange county special education|orange county workforce innovation high|orange cove high|orange glen high|orange grove high|orange high|orange unified alternative education|orange vista high|orangewood high|orchard view|orcutt academy charter|orestimba high|orland community day|orland high|orosi high|oroville high|oroville high community day|orr creek|ortega high|orthopaedic hospital|osagie international academy charter|osborne juvenile center|oscar de la hoya animo charter high|osprey learning center|otay ranch senior high|other county wide programs|otto a fischer|ousd community day|ousd edge virtual academy|owens valley community day|owens valley high|owensmouth continuation|oxford academy|oxford day academy|oxnard high|oxnard middle college high|p r i d e charter high|pacheco high|pacific beach high|pacific boulevard special education center|pacific career and technology high|pacific coast academy|pacific coast charter|pacific coast high|pacific collegiate charter|pacific community charter|pacific crest|pacific crest academy|pacific grove high|pacific high|pacific horizons high|pacific law academy|pacific learning center charter|pacific lodge placement cdc|pacific lodge residential education center|pacific shores high|pacific technology school orangevale|pacific technology school santa ana|pacific valley|pacific view academy|pacific view charter|pacific view charter 2 0|pacific view high|pacifica high|packard children s hospital stanford|packwood|packwood elementary|pajaro valley high|pajaro valley unified altern educ|palisade glacier high|palisade high|palisades charter high|palisades continuation|palisades high|palisades senior high|palm academy for learning|palm canyon|palm canyon continuation high|palm desert high|palm springs high|palm springs special education|palmdale academy charter|palmdale aerospace academy|palmdale high|palmiter community day|palmiter high|palmiter special education|palo alto high|palo alto middle college high|palo verde high|palo verde valley community day|paloma creek high|paloma valley high|palomar high|palomar high independent study|palomares academy of health science|palos verde continuation|palos verdes distance learning academy|palos verdes high|palos verdes peninsula high|panorama high|paradise charter network|paradise elearning academy|paradise high rise|paradise senior high|paragon avalon independent study|paramount alternative education center|paramount collegiate academy|paramount high|paramount high academy|paramount high west|paramount unified community day|paramount virtual academy|park west high|parkview|parlier alternative education center|parlier high|partnerships for student centered learning|pasadena community prep|pasadena high|pasadena unified alternative|paseo grande charter|paso robles community|paso robles high|passport academy|pathfinder high|pathway com charter|pathway community day|pathway high|pathway independent study|pathways academy charter|pathways academy charter adult education|pathways charter|pathways charter academy|pathways community|pathways for adult life skills|pathways prep academy|patricia dreizler continuation high|patriot high|patterson high|pbl high|peak prep pleasant valley|pegasus high|peninsula high|penny lane placement cdc|performance learning center cds|performing arts community at diego rivera learning complex|perris high|perris lake high|perris valley academy|pershing continuation high|pescadero continuation high|pescadero high|petaluma high|peter johansen high|petersen alternative center for education at john b allard|phillip j patino school of entrepreneurship|phineas banning senior high|phoenix|phoenix academy|phoenix academy residential education center|phoenix charter academy|phoenix charter academy college view|phoenix continuation|phoenix high|phoenix high community day|phoenix high ii|phoenix program|phoenix rising charter academy|phoenix rising high|phoenix secondary|piedmont high|piedmont hills high|pierce high|piercy high|pilarcitos alternative high|pine grove youth conservation camp|piner high|pinnacle academy charter independent study|pinnacle coastal valley high|pinnacles community|pinnacles high|pinole valley high|pioneer community|pioneer continuation high|pioneer high|pioneer plus|pioneer technical center|pioneer valley high|pittsburg senior high|pittsburg unified community day|pivot charter school north bay|pivot charter school north valley|pivot charter school north valley ii|pivot charter school riverside|pivot charter school riverside ii|pivot charter school san diego|pivot charter school san diego ii|pivot online charter north bay|placer coe independent home study|placer county community|placer county court|placer county pathways charter|placer county special education|placer high|plato high|plaza robles high|pleasant grove high|pleasant valley high|pleasanton community day|pleasanton unified alternative|pleasanton virtual academy|pliocene ridge junior senior h|plumas alternative education|plumas charter|plumas community day|plumas county community|plumas county rop|plumas lake charter|point arena high|point loma high|polaris high|polaris opportunity day|polytechnic academy|polytechnic high|pomona alternative|pomona cdc|pomona community day|pomona high|ponderosa high|pondorado alternative center|port of los angeles high|porter|porterville high|porterville military academy|portola butler continuation high|portola high|portola junior senior high|postal street academy|potter valley high|poway high|poway to palomar middle college high|poway unified alternative education|pregnant minors|pregnant minors program|premiere education charter|prepa tec los angeles high|preuss school ucsd|pride continuation|primavera|prime academy of excellence|princeton high|princeton high community day|princeton landing high|probation center|progressive academy|progressive education entrepreneurial charter|promise academy|prospect community day|prospect education center|prospect high|prospects high|prosser creek charter|providence|providence jr sr high|provisional accelerated learning academy|public safety academy|public service community at diego rivera learning complex|puc ca academy for liberal studies early college high|puc cals middle school and early college high|puc community charter early college high|puc community charter middle and puc community charter early college high|puc early college academy for leaders and scholars|puc lakeview charter high|puc triumph charter academy and puc triumph charter high|puc triumph charter high|pueblo de los angeles continuation|puente high|puente hills high|pvusd virtual academy|quartz hill high|quest academy community day|quest adult transition program|quincy community day|quincy junior senior high|r i s e academy|r k lloyde high|r rex parris high|rai online charter|raincross high|ralph j bunche academy|ralph j bunche continuation high|ralph richardson center|ramon c cortines school of visual and performing arts|ramona community|ramona high|ramona opportunity high|ramona unified community day|rancheria continuation|rancho alamitos high|rancho bernardo high|rancho buena vista high|rancho campana high|rancho cotate high|rancho cucamonga high|rancho del campo high rancho|rancho del mar high|rancho dominguez preparatory|rancho learning center|rancho los amigos hospital|rancho mirage high|rancho san juan high|rancho verde high|rancho vista high|ranger high|rare earth high|raymond granite high|reach academy|real alternative|realm charter|realm charter high|rebound|red bluff high|red bluff independent study high|red rock community day|redding collegiate academy|redding high|redding school of arts|redlands eacademy|redlands east valley high|redlands senior high|redondo beach learning academy|redondo beach virtual learning|redondo high|redondo union high|redwood alternative high|redwood coast montessori|redwood collegiate academy|redwood continuation high|redwood high|reedley high|reedley middle college high|reef sunset secondary community day|refugio high|reid high|renaissance|renaissance academy charter high|renaissance arts academy|renaissance charter|renaissance county community|renaissance court|renaissance high|renaissance high continuation|renaissance high for arts|render continuation high|render high|renew virtual academy k12 1|reseda charter high|resnik camp|rhythms of village charter high|rialto community day|rialto high|richard a alonzo community day|richard d browning high|richard h lewis alternative|richland continuation high|richmond high|richmond unified alter ed|ridgeview high|ridgway high|riley marcy new dawn|rim of world high|rim virtual academy|rincon high|rio americano high|rio cazadero high|rio contiguo|rio de plata continuation high|rio del rey high|rio del sol continuation high|rio linda high|rio mesa high|rio valley charter|rio verde academy|rio vista high|ripon alternative|ripon community day|ripon high|ripperdan community day|ripperdan high|rise|rise high|rise kohyang high|rising sun|rite of passage|river bend|river city high|river delta community day|river delta high elementary|river islands high|river oaks academy|river springs charter|river valley charter|river valley high|river view high|riverbank high|rivercrest preparatory|riverdale community day|riverdale high|riverdale joint unionhigh alter educ|riverdale virtual|riverside county community|riverside county juvenile court|riverside county opportunity|riverside county rop|riverside county special education|riverside preparatory|riverside stem academy|riverside virtual|riverview alternative education|riviera high|road to success academy at campus kilpatrick sdf|robert elliott alternative education center|robert f kennedy high|robert fulton college preparatory|robert h lewis continuation|robert k meyers high juvenil|robertson high|robeson school of visual and performing arts|rockey camp|rockey glenn camp|rocklin alternative education center|rocklin high|rocklin independent charter academy|rocky ridge high|rolling hills high|ron hockwalt academies|ronald e mcnair high|ronald reagan academy|roosevelt continuation|roosevelt high|rosalyn charter|rosamond high early college campus|rose city high|roseland charter|roselawn high|rosemead high|rosemont high|roseville high|rosie riveter charter high|round valley high|rowland assistive technology academy|rowland unified community day|roy a johnson high|royal high|royal sunset|rp bridge program|ruben s ayala high|ruben salazar continuation|rubidoux high|rudsdale continuation high|rudsdale senior high|russian river charter|s f county civic center secondary|s f county court woodside learning ctr|s f county opportunity|s f county special education|s f international high|s william abel academy|sacramento charter high|sacramento county community|sacramento county rop|sacramento high|sacramento juvenile court|sacramento new technology early college high|sacramento river discovery charter|sacramento valley technical high|saddleback high|sage creek high|sage oak charter|sage oak charter school keppel|sage oak charter school south|saint helena high|saint helena opportunities program|salinas community|salinas high|salisbury high|sam webb continuation|samueli academy|san andreas community day|san andreas continuation high|san andreas high|san andreas opportunity|san antonio continuation|san antonio high|san antonio rop|san benito county juvenile hall court|san bernardino county juvenile detention and assessment center|san bernardino county rop|san bernardino county special education|san bernardino high|san carlos high|san clemente high|san diego business leadership|san diego communication|san diego community high|san diego county community|san diego county court|san diego county juvenile court|san diego county special education|san diego high|san diego international studies|san diego leads|san diego metro career and tech|san diego mission academy|san diego mvp arts|san diego neighborhood homeschools|san diego school of creative performing art|san diego scpa|san diego senior high|san diego virtual|san diego workforce innovation high|san dieguito hs academy|san dimas high|san fernando cdc|san fernando senior high|san fernando valley juvenile h|san francisco county rop|san francisco flex academy|san francisco high|san gabriel high|san gabriel valley regional occupational program|san gorgonio high|san jacinto high|san jacinto leadership academy magnet|san jacinto middle college high|san jacinto valley academy|san joaquin building futures academy|san joaquin county community|san joaquin county rocp|san joaquin county special education|san joaquin high|san joaquin valley charter|san joaquin valley high|san jose community|san jose community high|san jose conservation corps charter|san jose high|san jose high academy plus|san jose unified alternative education|san jose valley continuation high|san juan choices charter|san juan high|san juan hills high|san leandro high|san leandro virtual academy|san lorenzo high|san lorenzo valley community|san lorenzo valley high|san luis coastal special education|san luis county special education|san luis high|san luis obispo county community|san luis obispo county juvenile court|san luis obispo high|san marcos bridge|san marcos high|san marcos senior high|san marin high|san marin high plus|san marino high|san mateo county rop|san mateo county special education|san mateo high|san mateo union high community day|san pasqual academy|san pasqual high|san pasqual valley high|san pasqual vocational academy|san pedro senior high|san rafael high|san ramon valley high|san ysidro high|sandy bluffs educ ctr|sanger high|sanger west high|sanhedrin alternative|sanhedrin high|santa ana high|santa ana virtual academy|santa barbara alternative|santa barbara alternative educ|santa barbara continuation high|santa barbara county community|santa barbara county juvenile court|santa barbara county rop south|santa barbara county special education|santa barbara senior high|santa clara community day|santa clara county community|santa clara county court|santa clara county rop north|santa clara county rop south|santa clara county special education|santa clara high|santa clarita valley early college high|santa clarita valley international|santa cruz county career advancement charter|santa cruz county community|santa cruz county court|santa cruz county cypress charter high|santa cruz county rop|santa cruz county special education|santa cruz high|santa fe high|santa lucia rop|santa maria high|santa monica community day cen|santa monica high|santa paula high|santa paula unified school district independent studies|santa rosa academy|santa rosa community day|santa rosa high|santa rosa high alternative education|santa rosa virtual charter high|santa susana high|santa teresa high|santa ynez valley union high|santana high|santee education complex|santiago high|sarah anthony|saratoga high|saugus high|sava sacramento academic and vocational academy|sava sacramento academic and vocational academy egusd|sava sacramento academic and vocational academy scusd|savanna high|save our future|sawtooth ridge community|sawtooth ridge community day|scale leadership academy|scale leadership academy east|school for entrepreneurship and technology|school for pregnant minors|school for school age mothers|school for visual arts and humanities|school of applied resources|school of arts and enterprise|school of business and technology|school of business and tourism at contreras learning complex|school of engineering and technology|school of engineering sciences|school of extended educational options|school of history and dramatic arts at sonia sotomayor learning academies|school of language development|school of law government at roosevelt high|school of science technology engineering math at roosevelt high|school of social justice and community develo|school of universal learning|school of unlimited learning|schurr high|science academy stem magnet|science technology engineering arts and mathematics at legacy high complex|scobee camp|scott camp|scott joseph camp|scott river community day|scott river high|scott valley community day|scotts valley high|scripps ranch high|scudder camp|scudder kenyon camp|seaside high|secondary hearing impaired|seed school of los angeles county|segerstrom high|selaco downey high|select community day|selma high|selma independent|sem yeto continuation high|sentinel high|sequoia|sequoia academy|sequoia career academy|sequoia community day|sequoia district community day|sequoia high|sequoia union high independent study|serramonte high|serrano high|shadow hills high|shadow ridge|shafter high|shandon community day|shandon high|shasta charter academy|shasta collegiate academy|shasta county independent study|shasta high|shasta independent learning center|shasta learning center opportunity|shasta plus|shasta springs charter|shasta trades academy|shasta trinity rop|shasta union high alternative education|shasta view academy|shattuck educational park|shattuck independent study|shaver lake educational center|shaver lake educational ctr|sheldon high|shereene wilkerson academy of excellence|sherman e burroughs high|sherman oaks center for enriched studies|sherman oaks community|sherman thomas charter high|shery high|shoreline high|shoreline independent study|shoshone high|siatech|siatech academy south|sierra academy of expeditionary learning|sierra alternative high|sierra alternative learning academy|sierra charter|sierra community day|sierra community day east|sierra community day west|sierra county special education|sierra crest|sierra foothill high|sierra high|sierra home|sierra independent study|sierra madre high|sierra nueva high|sierra pacific high|sierra pass|sierra sands community day|sierra summit academy|sierra vista|sierra vista charter high|sierra vista high|sigma continuation high|silicon valley career technical education|silicon valley essential high|silicon valley flex academy|silver creek high|silver springs high|silver valley academy|silver valley community day|silver valley high|silverado high|simi valley high|simon rodia continuation|siskiyou charter|siskiyou county rop|siskiyou county special education|six rivers charter high|sky mountain charter|skyline high|slover mountain high|slvusd charter|slvusd home and hospital|smith camp|smmusd community day|snowline academy|soar high|social justice leadership academy magnet at esteban e torres high no 5|social justice schools global issues academy at dr maya angelou community high|sojourner truth continuation|solano county community|solano county juvenile detention facility evergreen academy|solano county rop|soldier mountain high|soledad enrichment action charter high|soledad high|soledad transition center|soledad virtual academy|somavia high|somerset high|somis academy|sonoma county alternative education programs|sonoma county court|sonoma county rop|sonoma county special education|sonoma county virtual academy|sonoma mountain high|sonoma valley high|sonora high|sonora high community day|soquel high|sotomayor arts and sciences magnet|south area community day|south bay academy community day|south bay preparatory|south central community day ce|south coast continuation|south community|south county community|south county community day|south county consortium|south county virtual high|south east high|south el monte high|south fork high|south gate senior high|south high|south hills high|south lindhurst continuation high|south monterey county charter independent study program|south pasadena continuation|south pasadena senior high|south region community|south region community day|south region community school of chula vista|south region community school of national city|south region community school of san diego|south region court|south region high 12a technology arts and design high|south san francisco high|south siskiyou county special education|south sutter charter|south tahoe high|south valley high|southeast rop|southern california flex academy|southern california online academy|southern california roc|southern california school of arts and sciences|southern community day|southern humboldt community|southern humboldt community day|southern trinity community day|southern trinity high|southwest high|southwest senior high|southwood mental health center|southwood residential treatment center|space exploration academy|spartan academy|special education|special education day class|special education programs|special services constellation|spring hill high|spring ridge community day|squaw valley preparatory|stagg senior high|stanford new|stanislaus come back kids charter|stanislaus county community|stanislaus county independent study|stanislaus county special education|stanislaus county west campus|stanislaus teen recovery|steele canyon high|stella high charter academy|stellar charter|stellar secondary charter high|stem academy at bernstein high|steps community day|stockdale high|stockton collegiate international secondary|stockton early college academy|stockton high|stoney point continuation|stony point academy|strathmore high|street academy alternative high|strive academy|strongs creek community day|student empowerment academy|student services center|success high|success learning center|success one|sugar pine community day|sugarloaf mountain juvenile hall program|sultana high|summerville high|summit|summit charter|summit charter academy|summit community day|summit continuation|summit high|summit high community day|summit high ii|summit leadership academy high desert|summit preparatory charter high|summit preparatory high|summit public school denali|summit public school k2|summit public school rainier|summit public school shasta|summit public school tahoma|summit public school tamalpais|summit secondary|summit view independent study|sun valley charter|sun valley high|sun valley magnet|suncoast charter|suncoast preparatory academy|suncoast steam academy|sunny hills|sunny hills high|sunnyside high|sunrise continuation high|sunrise high|sunrise placement community da|sunset high|sunshine early childhood center|sunshine high|surfside academy|surfside high|surprise valley high|susan h nelson|susan miller dorsey senior high|susie matthews academy|sutter county special education|sutter peak charter academy|sutter union high|sven lokrantz special education center|svusd virtual academy|sweetwater community day|sweetwater high|sweetwater union alternative ed|sylmar biotech health and engineering magnet|sylmar charter high|synergy education project|synergy quantum academy|synergy school of arts and technology lancaster palmdale|t a p e program|t i m e community|table mountain|taft charter high|taft union high|tahoe truckee high|tahquitz high|tamalpais high|tamiscal high|taylion high desert academy adelanto|taylion san diego academy|taylion six rivers academy|teach tech charter high|technology high|teel|teen parent program|teenage parent program|tehachapi high|tehama county community|tehama county juvenile hall|tehama county rop|tehama elearning academy|tehama oaks high|temecula preparatory|temecula valley high|temescal canyon continuation|temescal canyon high|temescal high|temple city alternative|temple city high|templeton community day|templeton early college high|templeton high|templeton independent study high|tennyson high|terra linda high|terra nova high|tesoro high|theodore bird high|theodore roosevelt senior high|thirty second street usc performing arts|thomas downey high|thomas e mathews community|thomas jefferson senior high|thomas riley high|thompson peak charter|thornton high|thousand oaks high|thrall juvenile hall|three rivers high|thrive public|thurgood marshall|thurgood marshall charter high|thurgood marshall secondary|tide academy|tierra del sol continuation high|tioga community|tioga community day|tioga high|tokay high|tomales high|torrance high|torrance meridian academy|torrance opportunity|torrey pines high|trabuco hills high|trace|tracy high|tracy independent study charter|tranquillity high|transition continuation high|transition high|transition learning center|transitional learning center|transitional learning center charter|travis community day|travis education center|travis independent study|tri c community day|tri c opportunity|tri cities rop|tri community pau|tri county rop|tri mountain academy|tri valley community day|tri valley rop|trident continuation high|trinity county juvenile hall|trinity high|trinity river community day|triple junction high|triton academy|triumph academy|trivium charter|trivium charter school adventure|trivium charter school voyage|trona community day|trona high|troy high|tubman high|tulare county community|tulare county court|tulare county organization for vocational education rop|tulare jt union high alternative education|tulare technical preparatory high|tulare union high|tulare western high|tule continuation high|tulelake continuation high|tulelake high|tuolumne county cal safe program|tuolumne county community day high|tuolumne county community isp|tuolumne county special education|tuolumne high|turlock high|turner academy|tustin connect|tustin high|twain high|twelve bridges high|twentynine palms high|twin oaks high|twin palms continuation|two rivers community day|uc online academy imperial|ucla community k 12|ukiah community|ukiah high|ukiah independent study academy|ulysses s grant senior high|umoja international academy|union mine high|unity middle college high|university city high|university high|university high charter|university pathways medical magnet academy|university pathways public service academy|university prep|university prep fresno|university prep san bernardino|university preparatory|university preparatory academy charter|university preparatory charter academy|university preparatory high|university preparatory value high|upland high|uplift california north charter|uplift california south charter|uplift monterey|upper lake community day|upper lake high|urban corps of san diego county charter|urban pioneer experiential academy|vacaville community day prep|vacaville high|vail high|val verde academy|val verde high|val verde student success academy|valencia high|valhalla high|valiant academy of los angeles|valiant academy of southern california|valiant santa barbara|vallecito continuation high|vallejo adult transition|vallejo city unified alternative education|vallejo high|valley academy|valley academy of arts and sciences|valley alternative high|valley atwater community|valley center high|valley center prep|valley children s hospital|valley college high|valley community day|valley high|valley international preparatory high|valley life charter|valley livingston community day|valley los banos community|valley merced community|valley oak charter|valley oak continuation high|valley oak high|valley oak online learning academy|valley oaks|valley oaks center for enriched studies|valley oaks charter|valley oaks high|valley prep 9 12|valley robotics academy|valley rop|valley technical|valley teen ranch community day|valley view charter prep|valley view high|valley vista high|valor academy high|van nuys senior high|vanden high|vantage point charter|vasquez high|vaughn next century learning center|velocity international science and technology academy|venice senior high|ventana high|ventura county special education|ventura high|ventura islands high|ventura unified community day high|venture|venture academy|verdugo academy|verdugo hills senior high|via del campo continuation high|via high|via nueva academy|vicente martinez high|victor valley high|victor valley home academy|victor valley union alter ed dell|victor valley virtual academy|victory high|victress bower school for exceptional students|view park continuation|villa esperanza|villa park high|village academy high at indian hill|village high|village oaks high|vine street community day|vineyard alternative|vintage high|violet heintz education academy|virtual academy|virtual academy of arts entertainment|virtual academy of business entrepreneurship|virtual academy of international studies humanities|virtual academy steam|virtual high|visalia charter independent study|visalia technical early college|visilia independent study|vision quest career pathway|visions academy charter|visions in education|vista|vista alternative|vista bonita|vista community day high|vista continuation high|vista del lago high|vista del mar|vista east continuation|vista focus academy|vista high|vista independent study virtual academy|vista lago global academy|vista meridian global academy|vista murrieta high|vista norte public charter|vista nueva career and technology high|vista nueva high|vista oaks charter|vista real charter high|vista visions academy|vista west continuation high|visual and performing arts at legacy high complex|visual and performing arts charter|vocational education academy|von humboldt high|w e b dubois public charter|walker river high|wallenberg traditional high|wallis annenberg high|walnut high|walnutwood high|walter j katnich community day|walton development center|warner high|warner i|warner junior senior high|warren high|warrior academy high|wasco high|wasco independence high|washington high|washington middle college high|washington ridge high|waterford community day|waterford high|watsonville community|watsonville high|wccusd community day school program|we people high|weber institute|weed high|wellington m smith jr|wells high|wesm health sports medicine|west adams preparatory high|west campus|west county community high|west covina high|west end community|west fresno performing arts academy|west high|west hills high|west hills juvenile hall court|west hollywood opportunity|west park charter academy|west park high|west point alternative|west ranch high|west sacramento early college prep charter|west shores high|west side rop|west side valley high|west sonoma charter|west valley early college high|west valley high|westbrook academy|westchester secondary charter|western center academy|western orangeview 7 12|western sierra collegiate academy|westlake charter|westlake high|westminster high|westmont high|westmoor high|weston ranch high|westside high|westside independent study high|westview high|westwood charter|westwood high|whale gulch high|wheatland alternative education|wheatland charter academy|wheatland community day high|wheatland union high|whitcomb continuation high|white oak continuation high|whitewater junior senior high|whitman continuation|whitmore charter high|whitney high|whitney young continuation|whittier high|whittier k 12|whitton center|wildwood canyon special educa|will c wood high|will rogers continuation|william c overfelt high|william daylor high|william finch|william j johnston community day|william j knight high|william marian ghidotti early college high|william r rouse rop|william s hart high|william tell aggeler opportunity high|william workman high|williams junior senior high|willits area programs|willits charter|willits community|willits high|willits secondary community day|willow creek educ ctr|willow creek high|willow glen high|willow glen plus|willow high|willow park high|willows community high|willows high|willows high community day|wilmer amina carter high|wilson alternative|wilson continuation high|wilson high|windsor high|windsor oaks academy|winters high|wish academy high|wolfskill high|wonder to wisdom charter academy|wonderful college prep academy|wonderful college prep academy lost hills|wood high|woodbridge high|woodcreek high|woodfords high|woodlake community day|woodlake high|woodland jt unified alter educ|woodland polytechnic academy|woodland senior high|woodrow wilson high|woodrow wilson senior high|woodruff academy|woodside high|work training|work training center|workforce investment act charter|wscuhsd community day|yerba buena high|yes youth empowerment|yettem continuation high|ygnacio valley high|yokayo valley charter high|yokuts high|yolla bolly continuation high|yolo county career academy|yolo county rop|yolo county special education|yolo high|yolo youth academy|yorba linda high|york alternative learning center|yosemite day|yosemite high|yosemite park high|yosemite rop|yosemite valley charter|young adult program|youth camp|youth employment partnership charter|youth opportunities unlimited|youth opportunities unlimited alternative secondary|youthbuild charter school of california|youthbuild charter school of california central|yreka high|yreka union high alter educ prog|yreka union high community day|yuba city charter|yuba city charter high|yuba city high|yuba city independence academy|yuba county career preparatory charter|yuba county special education|yuba environmental science charter academy|yucaipa high|yucca valley high|ywca academy|zane grey continuation|zoe barnum high|zupanic virtual academy'.split('|'));
    // ---- HIGH SCHOOLS END ----
    // ---- SCORE ENGINE END ----
    // ---- WRITE-UP START: the score turned into plain sentences (templates, no AI, so it always agrees with the points) ----
    const WRITE_LEVEL = { high: 'High', medium: 'Medium', low: 'Low' };
    function writeUp(res, ev) {
        const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
        const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
        const fors = res.items.filter(i => i.kind === 'for' && i.key !== 'bolt' && i.key !== 'first' && i.key !== 'last');
        const names = res.items.filter(i => i.nameFor);
        const against = res.items.filter(i => i.kind === 'against' && i.key !== 'bolt' && i.key !== 'boltDifferent');
        const boltDiff = res.items.some(i => i.key === 'boltDifferent');
        const A = ev.A || {}, B = ev.B || {};
        const full = (s) => [s.first, s.last].filter(Boolean).join(' ');
        const out = { verdict: '', paragraphs: [] };
        const conflict = res.hard || against.some(i => i.key === 'dob' && !i.typo);
        out.verdict = res.level === 'high' ? 'Almost certainly the same person.'
            : res.level === 'medium' ? (res.thin ? 'Probably the same person, but the evidence is thin.' : 'Probably the same person.')
            : res.different ? 'Probably different people.'
            : conflict || boltDiff ? 'Possibly different people.' : 'Not enough to say.';
        // what lines up
        const nameBoth = names.length === 2 && names.every(n => !n.within && (n.key === 'first' ? n.pts >= SCORE_W.first[0] : n.pts >= SCORE_W.last[0]));
        const matchPhrases = [];
        if (nameBoth) matchPhrases.push('the same name (' + full(A) + ')');
        else names.forEach(n => matchPhrases.push(n.phrase));
        fors.forEach(i => { if (i.key !== 'emailNameHint' && i.key !== 'emailDob' && i.key !== 'addressName' && i.key !== 'phoneName') matchPhrases.push(i.phrase); });
        const hints = fors.filter(i => i.key === 'emailNameHint' || i.key === 'emailDob');
        if (matchPhrases.length) out.paragraphs.push('Both records have ' + list(matchPhrases) + '.');
        if (hints.length) out.paragraphs.push(cap(list(hints.map(h => h.phrase))) + '.');
        // what does not
        const aPhrases = against.map(i => i.phrase);
        const clauses = aPhrases.filter(p => /^one record/.test(p));
        const shows = aPhrases.filter(p => !/^one record/.test(p));
        const bad = (shows.length ? ['the records show ' + list(shows)] : []).concat(clauses);
        if (boltDiff) bad.push('Bolt flagged them as different people');
        if (bad.length) out.paragraphs.push((matchPhrases.length ? 'On the other hand, ' : 'Instead, ') + list(bad) + '.');
        // what is missing
        const label = { coyote: 'a Coyote ID', cas: 'a CAS ID', dob: 'a date of birth', email: 'an email address', phone: 'a phone number' };
        const miss = res.missing.filter(k => k !== 'cas').map(k => label[k]);
        if (res.level === 'high' && !res.thin) { /* nothing to add */ }
        else if (miss.length >= 3) out.paragraphs.push('The records don\'t both have ' + list(miss.slice(0, 3)) + ', so there is little to confirm the match.');
        else if (miss.length) out.paragraphs.push('Not compared (missing on at least one record): ' + list(miss) + '.');
        // Bolt's own score, always said (our chips replace Bolt's on the page, so this is where it can still be read)
        const bl = ev.bolt && ev.bolt.level, raw = ev.bolt && ev.bolt.raw;
        if (bl) out.paragraphs.push('Bolt\'s original score: ' + cap(bl) + '.');
        else if (ev.bolt && ev.bolt.error) out.paragraphs.push('Bolt\'s original score: Error (its own analysis failed), counted as ' + SCORE_W.boltError + ' points.');
        else if (raw) out.paragraphs.push('Bolt\'s original score: ' + cap(raw) + ', but Bolt\'s own text says they are different people, so the score was not counted.');
        else out.paragraphs.push('Bolt\'s original score could not be read.');
        return out;
    }
    // ---- WRITE-UP END ----
    // ---- ANALYSIS CARD: our rating and write-up replace Bolt's overview; a button brings Bolt's back ----
    // Differences always show in the diff form; matches are hidden there, but Bolt's own bullet list names the fields that
    // matched (with their values), so both are read: the form for what differs, Bolt's bullets for what is the same.
    const BOLT_FIELDS = [['dob', /birth|\bdob\b/i], ['phone', /phone|mobile|cell/i], ['email', /e-?mail/i], ['address', /address/i], ['first', /first\s*name|given name/i],
        ['last', /last\s*name|surname|family name/i], ['cas', /\bcas\b|cal state apply id/i], ['coyote', /coyote|student id|school id|campus id/i],
        ['studentType', /student type/i], ['level', /academic level/i], ['school', /^schools?$|school attended|previous school|high school|college attended/i]];
    function boltFieldKey(label) { const f = BOLT_FIELDS.find(([, re]) => re.test(label)); return f ? f[0] : null; }
    function readBoltSummary() {
        const el = document.querySelector('.analysis-summary');
        const out = { text: el ? el.textContent.trim() : '', different: false, present: !!(el && el.textContent.trim()) };
        if (!el) return out;
        out.different = /different (people|person|individuals?)|not (appear to be|the same)\s*(the same )?(person|people)/i.test(out.text);
        return out;
    }
    function gatherEvidence() {
        const sides = [{ emails: [] }, { emails: [] }];
        const addr = [null, null];
        getCheckRows().forEach(row => {
            const label = row.label, vals = [row.values[0].textContent, row.values[1].textContent];
            // Values that name themselves, wherever they are (the Identities section's rows are labelled "Identities" or nothing):
            // "School Id: 009000001", "Cas Id: 7000000001", "Email: …" / "School Email: …", and a coyote.csusb.edu address, which is
            // the student's Coyote ID (009000001@coyote.csusb.edu).
            vals.forEach((v, i) => {
                const m = v.match(/School Id:\s*(\d+)/i); if (m) sides[i].coyote = m[1];
                const c = v.match(/\bcas[\s_-]*id\s*[:=]?\s*(\d{5,})/i); if (c && !sides[i].cas) sides[i].cas = c[1];
                if (/\be-?mail\s*:/i.test(v)) (v.match(/[^\s,;<>()]+@[^\s,;<>()]+/g) || []).forEach(e => { if (!sides[i].emails.includes(e)) sides[i].emails.push(e); });
                const ce = v.match(/\b(\d{6,10})@coyote\.csusb\.edu\b/i); if (ce && !sides[i].coyoteMail) sides[i].coyoteMail = ce[1];
            });
            if (/preferred/i.test(label)) return;
            const key = boltFieldKey(label);
            if (!key) return;
            vals.forEach((v, i) => {
                if (isBlankValue(v)) return;
                if (key === 'email') { (v.match(/[^\s,;<>()]+@[^\s,;<>()]+/g) || []).forEach(e => { if (!sides[i].emails.includes(e)) sides[i].emails.push(e); }); }
                else if (key === 'address') { if (addr[i] === null) addr[i] = v; }
                else if (key === 'coyote' || key === 'cas') { const d = (v.match(/\d{5,}/) || [])[0]; if (d && !sides[i][key]) sides[i][key] = d; }
                else if (key === 'school') { sides[i].schools = (sides[i].schools || []).concat(scSchoolsOf(v)); if (!sides[i].school) sides[i].school = v.trim(); }
                else if (!sides[i][key]) sides[i][key] = v.trim();
            });
        });
        // a side with no School Id takes its Coyote ID from its coyote.csusb.edu email
        sides.forEach(s => { if (!s.coyote && s.coyoteMail) { s.coyote = s.coyoteMail; s.coyoteFrom = 'email'; } delete s.coyoteMail; });
        const bolt = readBoltSummary();
        if (!bolt.present) return null; // Bolt's overview has not rendered yet: its score and its "different people" are part of the rating
        // names from the contact cards when the form has no name rows
        const names = getContactNames();
        [0, 1].forEach(i => {
            if (!sides[i].first && !sides[i].last && names[i]) { const parts = names[i].split(/\s+/); sides[i].first = parts[0]; sides[i].last = parts.slice(1).join(' '); }
        });
        let addrState = null;
        if (addr[0] && addr[1]) { try { addrState = AddressComparer.compareAddresses(addr[0], addr[1]).areSame ? 'match' : 'mismatch'; } catch (e) { addrState = null; } }
        const app = findApplicantOnly();
        sides[0].applicant = app === 'left'; sides[1].applicant = app === 'right';
        const boltRaw = getBoltChipLevel();
        let boltLevel = boltRaw;
        if (boltLevel === 'high' && bolt.different) { console.log('[elm2] Bolt chip reads High but Bolt\'s text says different people: the chip is ignored'); boltLevel = null; }
        const chips = getScoreChips();
        return { A: sides[0], B: sides[1], addrState, bolt: { level: boltLevel, raw: boltRaw, different: bolt.different, error: scoreIsError() }, chips: { found: chips.length, levels: chips.map(c => chipLevel(c) || '?').join('/') } };
    }
    // For the console: what was read, without the values. Letters become x and digits 9, so a line shows which fields were
    // found and their shape (a date, an email, a 9 digit ID) but no names, dates of birth, emails or IDs.
    const scShape = (v) => typeof v === 'string' ? v.replace(/[A-Za-z\u00C0-\u024F]/g, 'x').replace(/\d/g, '9') : typeof v === 'number' ? 9 : v;
    const scShapeSide = (side) => { const o = {}; Object.keys(side).forEach(k => { o[k] = Array.isArray(side[k]) ? side[k].map(scShape) : scShape(side[k]); }); return o; };
    let anCache = { t: 0, key: '', out: null, kept: false };
    // The rating of the pair on screen: { res, ev, write }, or null until Bolt's overview has rendered.
    // It is remembered (saved by the pair's Spark IDs, which gives its chip on the list) as soon as it exists.
    // There is no rating (null) until the pair's matching rows have been read: one worked out from the rows that were showing (the "Hide
    // matching items" switch is on) would be a first score that the list's chip showed and then changed once the read finished. Once the
    // read is done the rating is worked out, saved, and the list's chip shows that one. (If the read does not finish, the cover gives up
    // after 8 s and the rating is worked out from what there is.) A rating is saved by the first call after it exists, even when that call
    // is served from the 400 ms cache: an auto-skip right after the read used to find the cached rating, take it for saved, and move on without it.
    function pairRead(key) {
        try {
            if (busyGaveUp === key) return true;
            if (peek.pair !== key || peek.owed) return false;
            if (peek.phase === 'opening' || peek.phase === 'restoring') return false;
            if (peek.phase === 'start') return !hideMatchingBtn(); // with no switch there is nothing to open
            return true;
        } catch (e) { return true; } // not set up yet (the script is still loading)
    }
    function currentRating() {
        const now = Date.now(), key = getPairKey();
        if (!pairRead(key)) return null;
        if (anCache.key === key && now - anCache.t < 400) {
            if (anCache.out && !anCache.kept) { anCache.kept = true; rememberRating(anCache.out.res); }
            return anCache.out;
        }
        let out = null;
        try { const ev = gatherEvidence(); if (ev) { const res = scorePair(ev); out = { ev, res, write: writeUp(res, ev) }; } } catch (e) { console.log('[elm2] analysis failed:', e); }
        anCache = { t: now, key, out, kept: false };
        if (out) { anCache.kept = true; rememberRating(out.res); }
        return out;
    }
    // The card's view: 'ours' (the write-up), 'points' (the table) or 'bolt' (Bolt's own write-up). Write-up or points is kept from pair
    // to pair (and across visits); Bolt's goes back to the one you were using when the pair changes.
    const AN_VIEW_KEY = 'elm2_an_view';
    const anView = { pair: '', mode: '', kept: (lsGet(AN_VIEW_KEY) === 'points' ? 'points' : 'ours') };
    // Department and blockers for the chips beside our score and the write-up (the popups for an appeal used to say this).
    function pairFlags() {
        const flags = [], notes = [];
        const blockers = getAllReasons();
        const has = (t) => blockers.find(b => b.type === t);
        const dept = detectActualDepartment().dept, wrong = has('department');
        const allowed = CFG.ALLOWED_DEPARTMENT;
        flags.push({ flag: 'dept', dept, text: dept, blocked: !!wrong,
            title: 'Department, read from the Workflows / Application rows' + (wrong ? '. Not one of your allowed departments (' + (allowed === 'none' ? 'none ticked' : allowed) + '), so this pair is blocked.' : '.') });
        if (wrong) notes.push('Blocked: this is a ' + dept + ' pair, which is not one of your allowed departments.');
        const side = (s) => s === 'left' ? 'Contact A (left)' : 'Contact B (right)';
        const appeal = has('appeal');
        if (appeal) {
            const where = (appeal.row && appeal.row.label ? 'the ' + appeal.row.label.trim() + ' row of ' : '') + side(appeal.side);
            const ok = isAllowedReason(appeal);
            flags.push({ flag: 'appeal', text: 'Appeal', blocked: !ok, title: 'The word "appeal" is in ' + where + (ok ? '. Appeals are allowed in your settings, so this pair is not blocked.' : '. This pair is blocked and cannot be merged.') });
            notes.push(ok ? 'Note: the word "appeal" is in ' + where + '. Appeals are allowed in your settings, so this pair is not blocked.' : 'Blocked: the word "appeal" is in ' + where + ', so this pair cannot be merged.');
        }
        const forbidden = has('forbidden');
        if (forbidden) {
            // Every forbidden entry reads Forbidden, like the list's badge (a name on the forbidden list, a test record, different School
            // IDs); the reason is in the chip's title and in the write-up.
            const test = forbidden.reason === 'test in name';
            const why = test ? 'a contact\'s name contains "test" (a test record)' : 'a contact\'s name is on the forbidden list';
            const ok = isAllowedReason(forbidden);
            flags.push({ flag: 'forbidden', text: 'Forbidden', blocked: !ok, title: (ok ? 'Note: ' : 'Blocked: ') + why + (ok ? '. Forbidden pairs are allowed in your settings, so this pair is not blocked.' : '. This pair cannot be merged.') });
            notes.push(ok ? 'Note: ' + why + '. Forbidden pairs are allowed in your settings, so this pair is not blocked.' : 'Blocked: ' + why + ', so this pair cannot be merged.');
        }
        // Different School IDs: the list's badge says Forbidden for them, so the chip does too (the score also counts them: different
        // Coyote IDs are -120, a hard conflict that caps the pair at Low). The pair is blocked from merging.
        if (!forbidden && has('student-id-mismatch')) {
            flags.push({ flag: 'forbidden', text: 'Forbidden', blocked: true, title: 'Blocked: the two contacts have different School IDs. This pair cannot be merged.' });
            notes.push('Blocked: the two contacts have different School IDs, so this pair cannot be merged.');
        }
        return { flags, notes };
    }
    // Why the total is the rating it is, in one sentence (the rules of scoreSlots).
    function ratingWhy(res) {
        const p = res.points;
        if (res.hard) return 'Different Coyote IDs are a hard conflict: the rating is Low whatever the points.';
        if (res.level === 'high') return p + ' points: High is ' + SCORE_CUT.high + '+.';
        if (res.level === 'medium') return p + ' points: Medium is ' + SCORE_CUT.medium + ' to ' + (SCORE_CUT.high - 1) + '.';
        return p + ' points: under ' + SCORE_CUT.medium + ' is Low.';
    }
    function pointsTable(res) {
        const t = document.createElement('table'); t.className = 'elm2-an-table';
        const head = t.createTHead().insertRow();
        // one sentence per rule (it names the field itself, so there is no separate field column), and a tag on the strong matches
        ['What we found', 'Points'].forEach((h, i) => { const th = document.createElement('th'); th.textContent = h; if (i === 1) th.className = 'elm2-an-num'; head.appendChild(th); });
        const body = t.createTBody();
        res.items.forEach(i => {
            const r = body.insertRow();
            const what = r.insertCell();
            what.textContent = i.phrase.charAt(0).toUpperCase() + i.phrase.slice(1);
            // strong matches (an ID, birth date, exact email, phone, address) are tagged for information; the rating is the points alone
            if (i.slot && SLOT_STRONG.includes(i.slot)) { const tag = document.createElement('span'); tag.className = 'elm2-an-strong'; tag.textContent = 'strong match'; what.append(' ', tag); }
            const c = r.insertCell(); c.className = 'elm2-an-num ' + (i.pts > 0 ? 'elm2-an-plus' : i.pts < 0 ? 'elm2-an-minus' : '');
            c.textContent = (i.pts > 0 ? '+' : '') + i.pts;
        });
        if (!res.items.length) { const r = body.insertRow(), c = r.insertCell(); c.colSpan = 2; c.textContent = 'Nothing to compare yet.'; }
        const foot = t.createTFoot();
        const tot = foot.insertRow();
        tot.insertCell().textContent = 'Total: ' + WRITE_LEVEL[res.level];
        const n = tot.insertCell(); n.className = 'elm2-an-num'; n.textContent = res.points;
        const why = foot.insertRow(); why.className = 'elm2-an-why';
        const w = why.insertCell(); w.colSpan = 2; w.textContent = ratingWhy(res);
        return t;
    }
    // Where the write-up (and, while loading, the placeholder lines) go: at the top of the card's content, and above the "Show engagement data"
    // button when that button sits before the content (in the card, outside its body): then right before the part of the card that holds it.
    function analysisAnchor(card, body) {
        const panel = card.querySelector('elm-duplicate-engagement-panel');
        if (panel && !body.contains(panel)) {
            let top = panel;
            while (top.parentElement && top.parentElement !== card && !top.parentElement.contains(body)) top = top.parentElement;
            if (top.parentElement && !top.contains(body) && (top.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_FOLLOWING)) return { host: top.parentElement, ref: top };
        }
        return { host: body, ref: body.firstChild };
    }
    function renderOurAnalysis() {
        const card = document.querySelector('bolt-card.analysis-card');
        const body = card && (card.querySelector(':scope > bolt-card-body, :scope > .bolt-card-body') || card);
        if (!body) return;
        // while the pair is being read (the cover is up) the numbers are not final, so they are not shown: the placeholder lines are
        const rating = busyNow ? null : currentRating();
        const old = card.querySelector('.elm2-an');
        let skel = card.querySelector('.elm2-an-skel');
        if (!rating) {
            if (old) old.remove();
            card.classList.remove('elm2-an-ours', 'elm2-an-bolt');
            // pulsing placeholder lines while the pair is read and the rating is on its way (not for good: with no Bolt overview the card falls back to Bolt's own)
            const waiting = busyNow || (isDedupReviewPage() && !!pairFirstSeenAt && Date.now() - pairFirstSeenAt < BUSY_MAX_MS);
            card.classList.toggle('elm2-an-wait', waiting);
            if (waiting && !skel) {
                skel = document.createElement('div'); skel.className = 'elm2-an-skel'; skel.setAttribute('aria-hidden', 'true');
                skel.innerHTML = '<div class="elm2-an-skel-bar"><span></span><span></span></div><span></span><span></span><span></span>';
                const at = analysisAnchor(card, body); at.host.insertBefore(skel, at.ref); // where the write-up goes: above Element's own content, the "Show engagement data" button included
            } else if (!waiting && skel) skel.remove();
            return;
        }
        card.classList.remove('elm2-an-wait');
        if (skel) skel.remove();
        const pk = getPairKey();
        if (anView.pair !== pk) { anView.pair = pk; anView.mode = anView.kept; }
        const mode = anView.mode || anView.kept;
        const { res, ev, write } = rating;
        const boltLevel = getBoltChipLevel();
        const { flags, notes } = pairFlags();
        // the twin rule applied (different first names with a shared address or birth date): a chip says so
        if (res.twins) flags.push({ flag: 'twins', text: 'Twins?', title: 'Different first names with the same ' + res.items.filter(i => i.twin && i.pts < 0).map(i => i.key === 'dob' ? 'birth date' : 'address').join(' and ') + ': these count against the pair (twins and siblings share them), and the same last name gives no points.' });
        const sig = JSON.stringify([pk, res.points, res.level, write.paragraphs, mode, boltLevel, flags, notes]);
        card.classList.toggle('elm2-an-bolt', mode === 'bolt');
        card.classList.toggle('elm2-an-ours', mode !== 'bolt');
        if (old && old.dataset.sig === sig) return;
        if (old) old.remove();
        const el = document.createElement('div');
        el.className = 'elm2-an'; el.dataset.sig = sig; el.dataset.view = mode;
        const bar = document.createElement('div'); bar.className = 'elm2-an-bar';
        const title = document.createElement('span'); title.className = 'elm2-an-title'; title.textContent = mode === 'bolt' ? 'Bolt analysis' : 'Dedup analysis';
        // our rating and points normally; with Bolt's write-up showing, Bolt's own score (its chip) instead
        const chip = document.createElement('span'), pts = document.createElement('span'); pts.className = 'elm2-an-pts';
        if (mode === 'bolt') {
            chip.className = 'elm2-an-chip elm2-an-' + (boltLevel || 'low'); chip.textContent = boltLevel ? WRITE_LEVEL[boltLevel] : 'No score';
            if (!boltLevel) chip.className = 'elm2-an-chip elm2-an-pending';
            chip.title = "Bolt's own score for this pair";
        } else {
            chip.className = 'elm2-an-chip elm2-an-' + res.level; chip.textContent = WRITE_LEVEL[res.level];
            chip.title = res.items.map(i => i.label + ' ' + (i.pts > 0 ? '+' : '') + i.pts).join('\n') + '\nTotal ' + res.points + ' points';
            pts.textContent = res.points + ' pts';
        }
        bar.append(title, chip, pts);
        // beside the score: the department, any blocker (appeal, forbidden, student ID) and, with ours showing, Bolt's original score
        flags.forEach(f => {
            const c = document.createElement('span'); c.className = 'elm2-an-flag'; c.dataset.flag = f.flag; c.textContent = f.text; c.title = f.title;
            if (f.dept) c.dataset.dept = f.dept;
            if (f.blocked) c.dataset.blocked = '1';
            bar.appendChild(c);
        });
        if (mode !== 'bolt') {
            const b = document.createElement('span'); b.className = 'elm2-an-flag'; b.dataset.flag = 'bolt';
            b.textContent = 'Bolt: ' + (boltLevel ? WRITE_LEVEL[boltLevel] : '?'); b.title = "Bolt's original score for this pair";
            bar.appendChild(b);
        }
        const views = document.createElement('span'); views.className = 'elm2-an-views'; views.setAttribute('role', 'group'); views.setAttribute('aria-label', 'Analysis view');
        [['ours', 'Write-up'], ['points', 'Points'], ['bolt', "Bolt's"]].forEach(([m, label]) => {
            const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'elm2-an-toggle'; btn.textContent = label;
            btn.setAttribute('aria-pressed', String(m === mode));
            btn.title = m === 'ours' ? 'Our write-up' : m === 'points' ? 'The points behind our score' : "Bolt's own write-up";
            btn.addEventListener('click', (e) => {
                e.preventDefault(); e.stopPropagation();
                anView.mode = m;
                if (m !== 'bolt') { anView.kept = m; lsSet(AN_VIEW_KEY, m); }
                renderOurAnalysis();
            });
            views.appendChild(btn);
        });
        bar.appendChild(views);
        el.appendChild(bar);
        const text = document.createElement('div'); text.className = 'elm2-an-text';
        const v = document.createElement('p'); v.className = 'elm2-an-verdict'; v.textContent = write.verdict; text.appendChild(v);
        notes.concat(write.paragraphs).forEach(t => { const p = document.createElement('p'); p.textContent = t; text.appendChild(p); });
        el.appendChild(text);
        el.appendChild(pointsTable(res));
        const at = analysisAnchor(card, body); at.host.insertBefore(el, at.ref);
        console.log('[elm2] analysis:', WRITE_LEVEL[res.level], res.points + ' pts |', res.items.map(i => i.key + ' ' + (i.pts > 0 ? '+' : '') + i.pts).join(', '), '| Bolt chips read:', ev.chips.found + ' (' + ev.chips.levels + ')', '| read (values masked):', JSON.stringify({ A: scShapeSide(ev.A), B: scShapeSide(ev.B), addr: ev.addrState, dobCounts: (ev.A.dob && ev.B.dob) ? [scDate(ev.A.dob) ? 'valid' : 'invalid', scDate(ev.B.dob) ? 'valid' : 'invalid'] : 'a date is missing' }));
    }
    // ---- ANALYSIS CARD END ----
    // ---- SCORE CHIPS: the chips on the list and in the review sidebar show our rating, "Pending" (in Bolt's blue) until a pair has been analysed ----
    // The review page remembers each rating it computes, keyed by the pair's two Spark IDs; a list row is matched to it through the
    // Spark IDs the Database script reads from the list API (data-csv-sparks). Without those, a row stays Pending.
    const RATINGS_KEY = 'elm_pair_ratings', RATINGS_MAX = 4000;
    // Each entry is [level code, time, the slots that applied] (see the rating as data, above). The slots are what is used; the level code is
    // kept for a person reading the store. An older entry has no slots (it was saved as a finished rating under whatever weights were in
    // force then, so it cannot be re-rated): its chip reads Pending until the pair is opened again.
    const RATING_CODE = { high: 'h', medium: 'm', low: 'l' };
    const levelOfSlots = new Map(); // slots text -> level under the current weights (the weights do not change while the page is open)
    let ratingsCache = null;
    // a pair rated in another tab or window (the installed app next to a browser tab) shows on this one's list too
    window.addEventListener('storage', (e) => { if (!e.key || e.key === RATINGS_KEY) ratingsCache = null; });
    function loadRatings() {
        if (ratingsCache) return ratingsCache;
        try { ratingsCache = JSON.parse(lsGet(RATINGS_KEY) || '{}'); } catch (e) { ratingsCache = null; }
        if (!ratingsCache || typeof ratingsCache !== 'object' || Array.isArray(ratingsCache)) ratingsCache = {};
        return ratingsCache;
    }
    const ratingKey = (a, b) => [a, b].sort().join('|');
    // ---- The row you open: a second tie between a list row and its pair, which needs no Spark IDs on the list ----
    // A click on a list row is remembered with the pair on screen at that moment. The first different pair rated after it is the one
    // that row opened, and the tie is kept (by the row's text, so it outlives a reload and Element451 reusing row elements). Moving on
    // to another pair without clicking a row ends it, so a "next" button never ties the wrong row.
    const ROWPAIRS_KEY = 'elm_row_pairs', ROWPAIRS_MAX = 4000;
    let rowPairsCache = null;
    window.addEventListener('storage', (e) => { if (!e.key || e.key === ROWPAIRS_KEY) rowPairsCache = null; });
    function loadRowPairs() {
        if (rowPairsCache) return rowPairsCache;
        try { rowPairsCache = JSON.parse(lsGet(ROWPAIRS_KEY) || '{}'); } catch (e) { rowPairsCache = null; }
        if (!rowPairsCache || typeof rowPairsCache !== 'object' || Array.isArray(rowPairsCache)) rowPairsCache = {};
        return rowPairsCache;
    }
    // The row's own words (names, emails): our chips and badges, numbers and time words ("2 days ago") left out, hashed.
    const ROW_SKIP = 'elm-deduplication-score-chip, .csv-dept-badge, [class*="elm2-"], [class*="csv-"]';
    const TIME_WORDS = /^(ago|just|now|today|yesterday|seconds?|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?|am|pm)$/;
    function rowPrint(row) {
        const words = [];
        // only our own things inside the row are skipped (the page around it carries elm2- classes too)
        const skip = (n) => { const el = n.parentElement && n.parentElement.closest(ROW_SKIP); return !!el && el !== row && row.contains(el); };
        const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT, { acceptNode: (n) => skip(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
        for (let n = walk.nextNode(); n; n = walk.nextNode()) (n.nodeValue.toLowerCase().match(/[a-zÀ-ɏ@._'-]{2,}/g) || []).forEach(w => { if (!TIME_WORDS.test(w)) words.push(w); });
        if (words.length < 2) return '';
        const s = words.join(' ');
        let h1 = 5381, h2 = 52711;
        for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = (h1 * 33) ^ c; h2 = (h2 * 31 + c) | 0; }
        return 'r' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + s.length.toString(36);
    }
    let openedRow = null; // { print, from: the pair on screen when the row was clicked, at, pair: the pair it opened }
    document.addEventListener('click', (e) => {
        const row = e.target && e.target.closest && e.target.closest('elm-review-queue-table bolt-row.cdk-row');
        if (!row) return;
        const print = rowPrint(row);
        if (!print) return;
        const { a, b } = getSparkIds();
        openedRow = { print, from: a && b ? ratingKey(a, b) : '', at: Date.now(), pair: '' };
    }, true);
    function tieOpenedRow(key) {
        if (!openedRow) return;
        if (openedRow.pair) { if (openedRow.pair !== key) openedRow = null; return; } // moved on without clicking a row
        if (key === openedRow.from) return; // the pair that was open before the click, still on screen while the new one loads
        if (Date.now() - openedRow.at > 60000) { openedRow = null; return; }
        openedRow.pair = key;
        const all = loadRowPairs();
        if (all[openedRow.print] && all[openedRow.print][0] === key) return;
        all[openedRow.print] = [key, Date.now()];
        const keys = Object.keys(all);
        if (keys.length > ROWPAIRS_MAX) keys.sort((x, y) => all[x][1] - all[y][1]).slice(0, keys.length - ROWPAIRS_MAX).forEach(k => delete all[k]);
        try { lsSet(ROWPAIRS_KEY, JSON.stringify(all)); } catch (e) { /* storage full */ }
    }
    const maskId = (id) => '…' + String(id).slice(-4);
    const pairLogged = new Set();
    function rememberRating(res) {
        const { a, b } = getSparkIds();
        if (!a || !b || !res || !res.slots) return;
        const all = loadRatings(), key = ratingKey(a, b), text = slotsToString(res.slots), code = RATING_CODE[res.level];
        tieOpenedRow(key);
        if (!pairLogged.has(key) && code) {
            pairLogged.add(key);
            const rows = Array.from(document.querySelectorAll('elm-review-queue-table bolt-row.cdk-row'));
            const bySparks = rows.some(r => { const ids = (r.getAttribute('data-csv-sparks') || '').split('|'); return ids.includes(a) && ids.includes(b); });
            console.log('[elm2] chips: rated the pair on screen (Spark IDs ' + maskId(a) + ', ' + maskId(b) + '): ' + CHIP_STYLE[res.level][0] + '. List row with these Spark IDs: ' +
                (rows.length ? (bySparks ? 'yes' : 'none of ' + rows.length + ' rows') : 'no list on the page') + '; row opened by a click: ' + (openedRow && openedRow.pair === key ? 'yes' : 'no') + '.');
        }
        if (!code || (all[key] && all[key][2] === text)) return;
        all[key] = [code, Date.now(), text];
        const keys = Object.keys(all);
        if (keys.length > RATINGS_MAX) keys.sort((x, y) => all[x][1] - all[y][1]).slice(0, keys.length - RATINGS_MAX).forEach(k => delete all[k]);
        try { lsSet(RATINGS_KEY, JSON.stringify(all)); } catch (e) { /* storage full: the rating just is not kept */ }
        requestAnimationFrame(() => runStep(syncScoreChips)); // the list's chip for this pair follows at once, while its profile is still open
    }
    // Saves the rating of the pair on screen now, worked out afresh, even while the cover is up (Auto-Skip and a merge call this once the
    // rows have been read). '' once it is saved under the pair's Spark IDs, else why not.
    function saveRatingNow() {
        const { a, b } = getSparkIds();
        if (!a || !b) return 'no Spark IDs on the form';
        if (!pairRead(getPairKey())) return 'the pair is still being read';
        anCache.t = 0; // not the cached one: it may be from before the rows were read
        const out = currentRating();
        if (!out) return 'no rating yet: Bolt\'s overview has not shown';
        if (!anCache.kept) { anCache.kept = true; rememberRating(out.res); }
        const hit = loadRatings()[ratingKey(a, b)];
        return hit && typeof hit[2] === 'string' ? '' : 'the rating could not be stored';
    }
    // Has the Database script record the pair on screen now, with its department (the list's department chip comes from that record) and
    // our points worked out afresh. Returns the event's detail: { handled, recorded, reason } (handled is unset without the Database script).
    function recordPairNow() {
        try { updateCsvSignal(); } catch (e) { /* the 1 s poll sets the signal anyway */ }
        const detail = {};
        document.dispatchEvent(new CustomEvent('elm2-record-pair', { detail }));
        return detail;
    }
    // 'none' (no rating under that key), 'old' (rated before slots were kept: reopen the pair) or the level
    function levelOfKey(key) {
        const hit = loadRatings()[key];
        if (!hit) return 'none';
        if (typeof hit[2] !== 'string') return 'old';
        let level = levelOfSlots.get(hit[2]);
        if (level === undefined) { const slots = slotsFromString(hit[2]), r = slots && scoreSlots(slots); level = r ? r.level : null; levelOfSlots.set(hit[2], level); }
        return level || 'none';
    }
    // { level, via, why }: via 'sparks' or 'opened'; with no level, why says what is missing (shown by the console report)
    function ratingForRow(row) {
        const ids = (row.getAttribute('data-csv-sparks') || '').split('|').filter(Boolean);
        let old = false;
        for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
            const l = levelOfKey(ratingKey(ids[i], ids[j]));
            if (l === 'old') old = true; else if (l !== 'none') return { level: l, via: 'sparks' };
        }
        const print = rowPrint(row), tie = print && loadRowPairs()[print];
        if (tie) {
            const l = levelOfKey(tie[0]);
            if (l === 'old') old = true; else if (l !== 'none') return { level: l, via: 'opened' };
        }
        // no rating of its own in this browser: the points the database holds for the pair (an earlier session, another browser, a database
        // that was merged in). Our own rating, when there is one, always wins.
        const pts = parseInt(row.getAttribute('data-csv-points'), 10);
        if (isFinite(pts)) return { level: pts >= SCORE_CUT.high ? 'high' : pts >= SCORE_CUT.medium ? 'medium' : 'low', via: 'database' };
        return { level: null, why: old ? 'old' : ids.length >= 2 ? 'unrated' : 'nosparks' };
    }
    const CHIP_STYLE = { high: ['High', '#2e7d32'], medium: ['Medium', '#ef6c00'], low: ['Low', '#d32f2f'], pending: ['Pending', 'var(--elm2-bolt-blue, #1976d2)'] };
    function setChip(chip, kind) {
        const [label, color] = CHIP_STYLE[kind];
        if (chip.dataset.elm2Label === label && chip.dataset.elm2Kind === kind) return;
        chip.dataset.elm2Label = label; chip.dataset.elm2Kind = kind;
        ['background-color', 'border-color'].forEach(p => chip.style.setProperty(p, color, 'important'));
        chip.style.setProperty('color', '#fff', 'important');
        chip.title = kind === 'pending' ? 'Open this pair to rate it' : 'Our rating of this pair';
    }
    // The list's chips, one line in the console whenever the count changes, saying why the Pending ones are Pending.
    let chipSummary = '';
    function chipReport() {
        return Array.from(document.querySelectorAll('elm-deduplication-score-chip bolt-chip')).map((chip, i) => {
            const row = chip.closest('bolt-row, .cdk-row, [role="row"]');
            const sidebar = !!chip.closest('elm-review-duplicates-sidebar, bolt-stackable-sidebar, bolt-stackable-sidebar-container');
            const r = row && !sidebar ? ratingForRow(row) : null;
            return { chip: i + 1, where: sidebar ? 'sidebar' : row ? (row.matches('elm-review-queue-table bolt-row.cdk-row') ? 'list row' : 'other row: <' + row.tagName.toLowerCase() + '>') : 'not in a row (rated as the pair on screen)',
                sparkIds: row ? (row.getAttribute('data-csv-sparks') || '').split('|').filter(Boolean).map(maskId).join(' ') : '',
                shows: chip.dataset.elm2Label || '', via: r && r.via || '', pendingBecause: r && !r.level ? r.why : '' };
        });
    }
    window.elm2ChipReport = () => { const t = chipReport(); console.table(t); return t.length + ' chips'; };
    function logChipSummary(rows) {
        if (!rows.length) return;
        const n = (f) => rows.filter(f).length;
        const rated = rows.filter(r => r.level), pend = rows.filter(r => !r.level);
        const all = loadRatings(), stored = Object.keys(all).length, old = Object.keys(all).filter(k => typeof all[k][2] !== 'string').length;
        const line = rows.length + ' on the list: ' + rated.length + ' rated (' + n(r => r.via === 'sparks') + ' by Spark IDs, ' + n(r => r.via === 'opened') + ' by the row you opened, ' + n(r => r.via === 'database') + ' from the database\'s points), ' +
            pend.length + ' Pending (' + n(r => r.why === 'nosparks') + ' with no Spark IDs from the Database script, ' + n(r => r.why === 'unrated') + ' not opened yet, ' + n(r => r.why === 'old') + ' rated before 2.270: reopen). ' +
            stored + ' pairs rated in this browser' + (old ? ' (' + old + ' from before 2.270)' : '') + ', ' + Object.keys(loadRowPairs()).length + ' rows tied by a click.';
        if (line === chipSummary) return;
        chipSummary = line;
        console.log('[elm2] chips: ' + line + ' Run elm2ChipReport() for each row.');
    }
    function syncScoreChips() {
        const listRows = [];
        document.querySelectorAll('elm-deduplication-score-chip bolt-chip').forEach(chip => {
            if (!chipLevel(chip) && /error/i.test(chip.textContent)) return; // Bolt's own error state is left as it is
            // the chip in the review sidebar (or anywhere outside a row) is the pair on screen; a chip in a row belongs to that row's pair
            const row = chip.closest('elm-review-duplicates-sidebar, bolt-stackable-sidebar, bolt-stackable-sidebar-container') ? null : chip.closest('bolt-row, .cdk-row, [role="row"]');
            if (!row) { const c = currentRating(); setChip(chip, c ? c.res.level : 'pending'); return; }
            const r = ratingForRow(row);
            listRows.push(r);
            setChip(chip, r.level || 'pending');
        });
        logChipSummary(listRows);
    }
    // ---- SCORE CHIPS END ----

    // (The possible-twins check that stood here is gone: the score's twin rule (SCORE_W twinLast / twinAddress / twinDob) handles twins,
    // and its Twins? chip beside the score says when it applied.)

    // =========================================================
    // FIELD RESOLUTION ENGINE
    // Same priority tiers as the classic script's autoResolveRows(), adapted
    // to operate on diff-row adapters. The "email open count" tier is back in
    // autoDualPersonalEmails(), fed by the collapsible engagement panel
    // (the "User Activity" section of the classic page no longer exists).
    // =========================================================
    function parseApplicationDate(text) {
        const dateMatch = text.match(/(?:updated at\s*)?(\w{3})\s+(\d{1,2}),?\s+(\d{4})\s*-?\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i);
        if (!dateMatch) return null;
        const months = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
        const month = months[dateMatch[1].toLowerCase()];
        const day = parseInt(dateMatch[2]);
        const year = parseInt(dateMatch[3]);
        let hour = parseInt(dateMatch[4]);
        const minute = parseInt(dateMatch[5]);
        const ampm = dateMatch[6].toUpperCase();
        if (ampm === 'PM' && hour !== 12) hour += 12;
        if (ampm === 'AM' && hour === 12) hour = 0;
        return new Date(year, month, day, hour, minute);
    }
    function getSelectedEmailSide() {
        for (const row of getDiffRowsByLabel('email')) {
            if (row.element.dataset.elm2ScriptSide) return row.element.dataset.elm2ScriptSide;
            if (row.leftSelected) return 'left';
            if (row.rightSelected) return 'right';
        }
        return null;
    }
    function findApplicantOnly() {
        const isUndergrad = detectActualDepartment().dept === 'UnderGrad';
        if (!isUndergrad) return null;
        for (const row of getCheckRows()) {
            const text = row.textContent;
            const leftText = row.values[0].textContent, rightText = row.values[1].textContent;
            if (text.includes('Cal State Apply Application')) {
                const leftHasCSU = leftText.includes('Cal State Apply Application');
                const rightHasCSU = rightText.includes('Cal State Apply Application');
                if (leftHasCSU && !rightHasCSU) return 'left';
                if (rightHasCSU && !leftHasCSU) return 'right';
                if (leftHasCSU && rightHasCSU) {
                    const leftDate = parseApplicationDate(leftText), rightDate = parseApplicationDate(rightText);
                    if (leftDate && rightDate) return leftDate >= rightDate ? 'left' : 'right';
                    if (leftDate) return 'left';
                    if (rightDate) return 'right';
                    return 'left';
                }
            }
            const applicationPattern = /type:\s*(Application Start|Application Submit|Application Complete|Admit)/i;
            const leftHasApp = applicationPattern.test(leftText), rightHasApp = applicationPattern.test(rightText);
            if (leftHasApp && !rightHasApp) return 'left';
            if (rightHasApp && !leftHasApp) return 'right';
            if (leftHasApp && rightHasApp) {
                const leftCount = (leftText.match(/type:\s*(Application|Admit)/gi) || []).length;
                const rightCount = (rightText.match(/type:\s*(Application|Admit)/gi) || []).length;
                if (rightCount > leftCount) return 'right';
                if (leftCount > rightCount) return 'left';
                const leftDate = parseApplicationDate(leftText), rightDate = parseApplicationDate(rightText);
                if (leftDate && rightDate) return rightDate > leftDate ? 'right' : 'left';
                return 'right';
            }
        }
        // Last: a CAS ID (Cal State Apply ID) on one side only. Only someone who applied through Cal State Apply has one, so it marks the
        // applicant when the application rows say nothing (not loaded yet, or worded differently). The value reads "Cas Id: 7000000002";
        // a blank side reads "-".
        const cas = [false, false];
        for (const row of getCheckRows()) {
            const casRow = /\bcas\b|cal state apply id/i.test(row.label || '');
            [0, 1].forEach(i => { const t = row.values[i].textContent; if (CAS_ID_RE.test(t) || (casRow && /\d{5,}/.test(t))) cas[i] = true; });
        }
        if (cas[0] !== cas[1]) return cas[0] ? 'left' : 'right';
        return null;
    }
    const CAS_ID_RE = /\bcas[\s_-]*id\s*[:=]?\s*\d{5,}/i;
    // The side that has a School / Coyote ID when the other has none (a School Id value, or a coyote.csusb.edu email, which is the
    // same ID). Like the applicant, it is the side every conflict row follows (UI 2.304). Same department gate as the applicant rule.
    const COYOTE_ID_RE = /School Id:\s*\d+|\b\d{6,10}@coyote\.csusb\.edu\b/i;
    function findIdSide() {
        if (detectActualDepartment().dept !== 'UnderGrad') return null;
        const has = [false, false];
        for (const row of getCheckRows()) [0, 1].forEach(i => { if (COYOTE_ID_RE.test(row.values[i].textContent)) has[i] = true; });
        return has[0] !== has[1] ? (has[0] ? 'left' : 'right') : null;
    }
    // The side every conflict row follows: the one with the School / Coyote ID, else the applicant. (If the applicant has none and
    // the other side has one, the ID side wins.)
    function findApplicantSide() { return findIdSide() || findApplicantOnly(); }
    const leadKind = () => findIdSide() ? 'id' : findApplicantOnly() ? 'applicant' : null;
    const leadLabel = () => leadKind() === 'id' ? 'Coyote ID' : 'Applicant';
    // The row that shows the applicant: the first Cal State Apply / application row the applicant side has (the same rows
    // findApplicantSide reads), else the row with its CAS ID. It gets an extra highlight on top of the applicant band.
    function findApplicantRow(side) {
        if (!side) return null;
        const i = side === 'left' ? 0 : 1;
        const rows = getDiffRows();
        if (leadKind() === 'id') return rows.find(r => COYOTE_ID_RE.test(r.values[i].textContent)) || null; // the row that shows the ID
        const appRe = /type:\s*(Application Start|Application Submit|Application Complete|Admit)/i;
        const byApplication = rows.find(r => r.values[i].textContent.includes('Cal State Apply Application') || appRe.test(r.values[i].textContent));
        if (byApplication) return byApplication;
        return rows.find(r => CAS_ID_RE.test(r.values[i].textContent) || (/\bcas\b|cal state apply id/i.test(r.label || '') && /\d{5,}/.test(r.values[i].textContent))) || null;
    }
    // The profile that was created later, from the "Created <date>" line on each contact card (A = left,
    // B = right). Returns 'left' / 'right', or null if either date is missing or they are equal.
    function getMostRecentProfileSide() {
        const created = getContactCards().map(card => {
            const item = Array.from(card.querySelectorAll('.contact-card-meta-item')).find(it => {
                const l = it.querySelector('.contact-card-meta-label');
                return l && /created/i.test(l.textContent);
            });
            const v = item && item.querySelector('.contact-card-meta-value');
            const m = v && v.textContent.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
            return m ? new Date(parseInt(m[3], 10), parseInt(m[1], 10) - 1, parseInt(m[2], 10)).getTime() : null;
        });
        if (created.length < 2 || created[0] === null || created[1] === null || created[0] === created[1]) return null;
        return created[0] > created[1] ? 'left' : 'right';
    }
    const isBlankValue = (t) => !t || /^[-\u2013\u2014\s]+$/.test(t);
    function autoResolveRows() {
        const applicantSide = findApplicantSide();
        const rows = getDiffRows().filter(r => r.isConflict && !r.element.dataset.elm2AutoResolved);
        rows.forEach(row => {
            const text = row.textContent;
            const leftText = row.values[0].textContent, rightText = row.values[1].textContent;
            if (!leftText || !rightText) return;
            if (applicantSide) {
                row.element.dataset.elm2AutoResolved = 'true';
                // The applicant side wins, except where it has nothing ("-") and the other side does.
                const otherSide = applicantSide === 'left' ? 'right' : 'left';
                const appText = applicantSide === 'left' ? leftText : rightText;
                const otherText = applicantSide === 'left' ? rightText : leftText;
                if (isBlankValue(appText) && !isBlankValue(otherText)) {
                    currentRule = 'applicant side is blank -> side with data';
                    applyScriptPick(row, otherSide);
                    return;
                }
                currentRule = leadKind() === 'id' ? 'follows the side with the School/Coyote ID' : 'follows applicant side (Application/Cal State Apply)';
                applyScriptPick(row, applicantSide);
                return;
            }
            // One side blank ("-"), the other has data: nothing to decide, so we have no
            // opinion and leave Bolt's pick alone. Runs AFTER the applicant-side rule
            // (which outranks everything) but before the pattern rules below, so the
            // legacy default-to-left can never pick an empty side.
            if (isBlankValue(leftText) !== isBlankValue(rightText)) {
                row.element.dataset.elm2AutoResolved = 'true';
                return;
            }
            // Email preference
            currentRule = 'personal email preferred';
            if (row.label.toLowerCase().includes('email')) {
                const personalDomains = PERSONAL_DOMAINS;
                const leftIsPersonal = personalDomains.some(d => leftText.toLowerCase().includes('@' + d));
                const rightIsPersonal = personalDomains.some(d => rightText.toLowerCase().includes('@' + d));
                if (leftIsPersonal && !rightIsPersonal) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'left'); return; }
                if (rightIsPersonal && !leftIsPersonal) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'right'); return; }
                if (leftIsPersonal && rightIsPersonal) { row.element.dataset.elm2AutoResolved = 'true'; row.element.dataset.elm2DualPersonal = 'true'; return; }
            }
            // csusb.major preference
            currentRule = 'csusb.major';
            if (/csusb\.major\./i.test(text)) {
                const leftHas = /csusb\.major\./i.test(leftText), rightHas = /csusb\.major\./i.test(rightText);
                if (leftHas && !rightHas) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'left'); return; }
                if (rightHas && !leftHas) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'right'); return; }
                if (leftHas && rightHas) {
                    // both have it: the rule cannot decide, so without a Bolt pick the pair needs a human
                    row.element.dataset.elm2AutoResolved = 'true';
                    row.element.dataset.elm2NeedsReview = '1';
                    return;
                }
            }
            // csusb.school preference (Student Type rows)
            currentRule = 'csusb.school';
            if (text.includes('Student Type') && /csusb\.school\.\d+/i.test(text)) {
                const schoolPattern = /csusb\.school\.\d+/i;
                const leftHas = schoolPattern.test(leftText), rightHas = schoolPattern.test(rightText);
                if (leftHas && !rightHas) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'left'); return; }
                if (rightHas && !leftHas) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'right'); return; }
                if (!leftHas && !rightHas) return;
                if (leftHas && rightHas) {
                    row.element.dataset.elm2AutoResolved = 'true';
                    row.element.dataset.elm2NeedsReview = '1';
                    return;
                }
            }
            // Date of Birth — reject invalid years
            currentRule = 'date of birth validity';
            if (row.label.toLowerCase().includes('birth')) {
                const leftYear = leftText.match(/\b(\d{4})\b/), rightYear = rightText.match(/\b(\d{4})\b/);
                const leftInvalid = leftYear && (leftYear[1].startsWith('0') || parseInt(leftYear[1]) < 1900);
                const rightInvalid = rightYear && (rightYear[1].startsWith('0') || parseInt(rightYear[1]) < 1900);
                if (leftInvalid && !rightInvalid) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'right'); return; }
                if (rightInvalid && !leftInvalid) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'left'); return; }
            }
            // First Generation Student — prefer Yes over No
            currentRule = 'first generation = yes';
            if (row.label.toLowerCase().includes('first generation')) {
                const leftYes = /\byes\b/i.test(leftText), rightYes = /\byes\b/i.test(rightText);
                const leftNo = /\bno\b/i.test(leftText), rightNo = /\bno\b/i.test(rightText);
                if (leftYes && rightNo) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'left'); return; }
                if (rightYes && leftNo) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'right'); return; }
            }
            // Intended Term — prefer later term code
            currentRule = 'later intended term';
            if (row.label.toLowerCase().includes('intended term')) {
                const termCodePattern = /\((\d{4})\)/;
                const leftCodeMatch = leftText.match(termCodePattern), rightCodeMatch = rightText.match(termCodePattern);
                if (leftCodeMatch && rightCodeMatch) {
                    const leftCode = parseInt(leftCodeMatch[1]), rightCode = parseInt(rightCodeMatch[1]);
                    if (rightCode > leftCode) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'right'); return; }
                    if (leftCode > rightCode) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'left'); return; }
                }
            }
            // Name case preference — Title Case over ALL CAPS / all lowercase
            currentRule = 'name case';
            if (row.label.toLowerCase().includes('name') && !row.label.toLowerCase().includes('email')) {
                if (leftText.toLowerCase() === rightText.toLowerCase() && leftText !== rightText) {
                    const isAllUpper = (s) => s === s.toUpperCase() && s !== s.toLowerCase();
                    const isAllLower = (s) => s === s.toLowerCase() && s !== s.toUpperCase();
                    // a single letter (an initial) has no "Title Case": the capital is the right form, so "I" beats "i"
                    const isTitleCase = (s) => (s.length === 1 ? isAllUpper(s) : !isAllUpper(s) && !isAllLower(s));
                    if (isTitleCase(rightText) && !isTitleCase(leftText)) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'right'); return; }
                    if (isTitleCase(leftText) && !isTitleCase(rightText)) { row.element.dataset.elm2AutoResolved = 'true'; applyScriptPick(row, 'left'); return; }
                }
            }
        });
    }
    const PERSONAL_DOMAINS = ['gmail.com', 'yahoo.com', 'icloud.com', 'hotmail.com', 'aol.com', 'me.com', 'outlook.com', 'live.com', 'msn.com', 'protonmail.com', 'proton.me'];
    // An email row that conflicts, where both sides are personal addresses (the dual-personal tiebreak applies).
    function rowIsDualPersonalEmail(row) {
        if (!row.isConflict || !/email/i.test(row.label || '')) return false;
        const l = row.values[0].textContent.toLowerCase(), r = row.values[1].textContent.toLowerCase();
        return PERSONAL_DOMAINS.some(d => l.includes('@' + d)) && PERSONAL_DOMAINS.some(d => r.includes('@' + d));
    }
    // ENGAGEMENT: the merge screen has a collapsed "Show engagement data" panel; opened, it is a table
    // (#duplicate-engagement-details) with a row per measure and a cell per contact, e.g. "1743 user actions",
    // "0 email opens", "0 email clicks", "0 sms clicks", "0 logins". Returns { 'email opens': [a, b], ... } or null
    // while the table is not on screen.
    function readEngagement() {
        const rows = document.querySelectorAll('#duplicate-engagement-details bolt-row');
        if (!rows.length) return null;
        const out = {};
        rows.forEach(r => {
            const cells = Array.from(r.querySelectorAll('bolt-cell')).map(c => c.textContent.trim());
            const m = cells.map(t => t.match(/^([\d,]+)\s+(.+)$/i));
            // The measure is the label only: "3 email opens, last open at Jan 11, 2026 - 6:00 AM" and "1 email click, last
            // click at …" are "email opens" and "email clicks" (the part after a comma goes, and so does singular vs plural).
            const measure = (t) => t.toLowerCase().replace(/,.*$/, '').trim().replace(/s$/, '') + 's';
            if (m.length >= 2 && m[0] && m[1]) out[measure(m[0][2])] = [parseInt(m[0][1].replace(/,/g, ''), 10), parseInt(m[1][1].replace(/,/g, ''), 10)];
        });
        return Object.keys(out).length ? out : null;
    }
    // Opens the engagement panel once per pair (the data is only in the page while it is expanded). It is left
    // open afterwards so the numbers the pick was based on are visible.
    let engagementOpenedFor = '';
    function requestEngagementPanel() {
        const key = getPairKey();
        if (engagementOpenedFor === key) return;
        const btn = document.querySelector('elm-duplicate-engagement-panel button.engagement-toggle[aria-expanded="false"]');
        if (!btn) return;
        engagementOpenedFor = key;
        console.log('[elm2] opening the engagement panel (dual personal emails)');
        btn.click();
    }
    // True when this pair's decision needs the engagement numbers and they are not available yet.
    function waitingForEngagement() {
        if (findApplicantSide() || readEngagement()) return false;
        if (!getDiffRows().some(rowIsDualPersonalEmail)) return false;
        if (!document.querySelector('elm-duplicate-engagement-panel')) return false; // no panel: nothing to wait for
        requestEngagementPanel();
        return true;
    }
    // Dual-personal-email tiebreak: more email opens, then more email clicks, then name/DOB-in-email.
    function autoDualPersonalEmails() {
        currentRule = 'dual personal email tiebreak';
        const rows = getDiffRows().filter(r => r.isConflict && r.element.dataset.elm2DualPersonal && !r.element.dataset.elm2DualResolved);
        const names = getContactNames();
        const [firstA = '', ...restA] = (names[0] || '').toLowerCase().split(/\s+/);
        const [firstB = '', ...restB] = (names[1] || '').toLowerCase().split(/\s+/);
        const lastA = restA.join(' '), lastB = restB.join(' ');
        let birthYearLeft = '', birthYearRight = '', leftYearValid = false, rightYearValid = false;
        for (const row of getDiffRowsByLabel('birth')) {
            const leftMatch = row.values[0].textContent.match(/\b(\d{4})\b/);
            const rightMatch = row.values[1].textContent.match(/\b(\d{4})\b/);
            if (leftMatch) { birthYearLeft = leftMatch[1]; leftYearValid = !birthYearLeft.startsWith('0') && parseInt(birthYearLeft) >= 1900; }
            if (rightMatch) { birthYearRight = rightMatch[1]; rightYearValid = !birthYearRight.startsWith('0') && parseInt(birthYearRight) >= 1900; }
        }
        const emailContainsName = (email, name) => {
            if (!name || !email) return false;
            if (email.includes(name)) return true;
            return name.split(/[\s-]+/).filter(p => p.length >= 3).some(p => email.includes(p));
        };
        const checkYearInEmail = (email, year) => !!year && (email.includes(year) || email.includes(year.slice(1)) || email.includes(year.slice(2)));
        const engagement = readEngagement();
        rows.forEach(row => {
            const leftLower = row.values[0].textContent.toLowerCase();
            const rightLower = row.values[1].textContent.toLowerCase();
            // Priority: email opens, then email clicks (Contact A = left, B = right), then first name, last name, birth year
            if (engagement) {
                for (const measure of ['email opens', 'email clicks']) {
                    const v = engagement[measure];
                    if (v && v[0] !== v[1]) {
                        const side = v[0] > v[1] ? 'left' : 'right';
                        console.log('[elm2] Dual personal emails: ' + measure + ' A ' + v[0] + ' vs B ' + v[1] + ' ->', side);
                        currentRule = 'dual personal email: more ' + measure;
                        row.element.dataset.elm2DualResolved = 'true'; applyScriptPick(row, side);
                        return;
                    }
                }
                currentRule = 'dual personal email tiebreak';
            }
            const leftFirst = emailContainsName(leftLower, firstA) || emailContainsName(leftLower, firstB);
            const rightFirst = emailContainsName(rightLower, firstA) || emailContainsName(rightLower, firstB);
            if (leftFirst && !rightFirst) { row.element.dataset.elm2DualResolved = 'true'; applyScriptPick(row, 'left'); return; }
            if (rightFirst && !leftFirst) { row.element.dataset.elm2DualResolved = 'true'; applyScriptPick(row, 'right'); return; }
            const leftLast = emailContainsName(leftLower, lastA) || emailContainsName(leftLower, lastB);
            const rightLast = emailContainsName(rightLower, lastA) || emailContainsName(rightLower, lastB);
            if (leftLast && !rightLast) { row.element.dataset.elm2DualResolved = 'true'; applyScriptPick(row, 'left'); return; }
            if (rightLast && !leftLast) { row.element.dataset.elm2DualResolved = 'true'; applyScriptPick(row, 'right'); return; }
            const leftYear = (leftYearValid && checkYearInEmail(leftLower, birthYearLeft)) || (rightYearValid && checkYearInEmail(leftLower, birthYearRight));
            const rightYear = (leftYearValid && checkYearInEmail(rightLower, birthYearLeft)) || (rightYearValid && checkYearInEmail(rightLower, birthYearRight));
            if (leftYear && !rightYear) { row.element.dataset.elm2DualResolved = 'true'; applyScriptPick(row, 'left'); return; }
            if (rightYear && !leftYear) { row.element.dataset.elm2DualResolved = 'true'; applyScriptPick(row, 'right'); return; }
            row.element.dataset.elm2DualResolved = 'true'; row.element.dataset.elm2NeedsReview = '1'; // no tiebreaker: a human decides
        });
    }
    function autoResolveAddresses() {
        currentRule = 'address comparison';
        const applicantSide = findApplicantSide();
        const rows = getDiffRowsByLabel('address').filter(r => r.isConflict && !r.element.dataset.elm2AddressResolved);
        rows.forEach(row => {
            const leftText = row.values[0].textContent, rightText = row.values[1].textContent;
            if (!leftText || !rightText) return;
            row.element.dataset.elm2AddressResolved = 'true';
            if (applicantSide) {
                const appText = applicantSide === 'left' ? leftText : rightText;
                const otherText = applicantSide === 'left' ? rightText : leftText;
                if (isBlankValue(appText) && !isBlankValue(otherText)) {
                    currentRule = 'applicant side is blank -> side with data';
                    applyScriptPick(row, applicantSide === 'left' ? 'right' : 'left');
                    return;
                }
                currentRule = leadKind() === 'id' ? 'follows the side with the School/Coyote ID' : 'follows applicant side (Application/Cal State Apply)';
                applyScriptPick(row, applicantSide);
                return;
            }
            currentRule = 'address comparison';
            const comparison = AddressComparer.compareAddresses(leftText, rightText);
            const winner = comparison.winner;
            // A tie (same address, equal completeness; different addresses) or two broken addresses:
            // the rule cannot decide, so without a Bolt pick the pair needs a human.
            if (winner !== 'left' && winner !== 'right') row.element.dataset.elm2NeedsReview = '1';
            if (winner === 'left' || winner === 'right') applyScriptPick(row, winner);
        });
    }
    // Rows Bolt left unselected and no rule covers (Milestones, Sources and other list-type rows, most
    // often) still need a side. Order: the side with data when one side is blank, then the more recent
    // profile (Created date), then the side of the selected email, then an arbitrary but stable side
    // (a hash of the pair, so a revisited pair gets the same answer). Rows where a rule applied but
    // could not decide (elm2NeedsReview) are left alone: those pairs go to manual review.
    function autoFillUnselected() {
        getDiffRows().filter(r => r.isConflict).forEach(row => {
            const d = row.element.dataset;
            if (d.elm2AiSide || d.elm2ScriptSide || d.elm2NeedsReview || row.otherSelected) return;
            const l = row.values[0].textContent, r = row.values[1].textContent;
            let side = null;
            if (isBlankValue(l) !== isBlankValue(r)) { side = isBlankValue(l) ? 'right' : 'left'; currentRule = 'fallback: one side blank -> side with data'; }
            if (!side) { side = getMostRecentProfileSide(); if (side) currentRule = 'fallback: more recent profile'; }
            if (!side) { side = getSelectedEmailSide(); if (side) currentRule = 'fallback: follows the selected email'; }
            if (!side) { side = parseInt(hashStr(getContactNames().join('|') + '||' + row.key).slice(-2), 36) % 2 ? 'left' : 'right'; currentRule = 'fallback: arbitrary (stable)'; }
            console.log('[elm2] Filled', row.label || '(unnamed)', '->', side, '|', currentRule);
            applyScriptPick(row, side);
        });
    }
    function runAutoResolution() {
        computeAutoApplyForPair();
        autoResolveRows();
        autoDualPersonalEmails();
        autoResolveAddresses();
        autoFillUnselected();
    }

    // =========================================================
    // AI-VS-SCRIPT PICK COMPARISON
    // Every row where both elm2AiSide (Bolt's original default, captured by
    // snapshotNativeSelections()) and elm2ScriptSide (our resolution engine's
    // pick, stamped by applyScriptPick()) are known can be compared. Rows the
    // script had no opinion on (no rule matched, or it left a tie for manual
    // review) simply have no elm2ScriptSide and are left out of the count —
    // there's nothing to switch on those.
    // =========================================================
    function clearPickClasses(root) {
        root.querySelectorAll('.elm2-agree-pick, .elm2-pick-bolt, .elm2-pick-ours').forEach(el => el.classList.remove('elm2-agree-pick', 'elm2-pick-bolt', 'elm2-pick-ours'));
    }
    // Yellow background behind the applicant side across the whole field list, as in
    // the classic layout: from the field label through that side's value and arrows,
    // including the header row. It's painted as each row's own background, so the
    // entries on top keep their green/blue/orange colors. Plus a yellow contact card.
    function clearApplicantBand() {
        document.querySelectorAll('[data-elm2-band]').forEach(el => {
            el.style.backgroundImage = '';
            el.removeAttribute('data-elm2-band');
        });
        const o = document.getElementById('elm2-applicant-outline');
        if (o) o.remove();
        const m = document.getElementById('elm2-applicant-row-mark');
        if (m) m.remove();
    }
    // Medium and Low score chips get a solid orange / red fill with white text, like High.
    // Applied as inline !important on the chip because Element451's own per-level fill
    // rules beat any stylesheet rule we can write (e.g. an !important rule inside a
    // cascade layer outranks an unlayered one regardless of specificity); inline
    // !important outranks all of them.
    function colorScoreChips() {
        const colors = { medium: '#ef6c00', low: '#d32f2f' };
        document.querySelectorAll('elm-deduplication-score-chip bolt-chip').forEach(chip => {
            const level = chip.classList.contains('score-chip-medium') ? 'medium'
                : chip.classList.contains('score-chip-low') ? 'low' : '';
            if (!level || chip.dataset.elm2Kind) return; // a chip that shows our rating has its own colour
            const c = colors[level];
            chip.style.setProperty('background-color', c, 'important');
            chip.style.setProperty('border-color', c, 'important');
            chip.style.setProperty('color', '#fff', 'important');
            const label = chip.querySelector('.bolt-chip-text');
            if (label) label.style.setProperty('color', '#fff', 'important');
        });
    }
    // Keeps the pinned queue nav below Element451's own header if that is sticky/fixed.
    function pinReviewQueueNav() {
        if (!document.querySelector('.review-queue-nav')) return;
        const hdr = document.querySelector('.bolt-stackable-sidebar-header-wrapper');
        let top = 0;
        if (hdr) {
            const pos = getComputedStyle(hdr).position;
            if (pos === 'sticky' || pos === 'fixed' || pos === 'absolute') top = Math.round(hdr.getBoundingClientRect().height);
        }
        document.documentElement.style.setProperty('--elm2-nav-top', top + 'px');
    }
    // When the Auto-Apply slider is changed mid-review, apply our suggestions if the new
    // level now covers this pair (lowering it never undoes anything already applied).
    function reapplyForLevel() {
        if (!computeAutoApplyForPair()) return;
        getDiffRows().forEach(row => {
            const side = row.element.dataset.elm2ScriptSide;
            if (side) row.selectSide(side);
        });
    }
    function annotateApplicantSide() {
        document.querySelectorAll('.elm2-applicant-card').forEach(el => el.classList.remove('elm2-applicant-card'));
        if (!CFG.HIGHLIGHT_ROWS || document.body.classList.contains('elm2-blocked')) { clearApplicantBand(); return; }
        const side = findApplicantSide();
        const form = getDiffForm();
        const formEl = form ? form.querySelector('form.diff-form') : null;
        if (!side || !formEl) { clearApplicantBand(); return; }
        const card = getContactCards()[side === 'left' ? 0 : 1];
        if (card) card.classList.add('elm2-applicant-card');

        // The band ends at the applicant contact's OWN arrow button (not the whole
        // arrow group, which also contains the other contact's arrow).
        const arrowSel = side === 'left' ? '[title="Keep Contact A"]' : '[title="Keep Contact B"]';
        const ref = Array.from(formEl.querySelectorAll('.diff-row')).find(r => r.querySelector(':scope > .diff-actions > .diff-action-button' + arrowSel));
        if (!ref) { clearApplicantBand(); return; }
        const arrow = ref.querySelector(':scope > .diff-actions > .diff-action-button' + arrowSel).getBoundingClientRect();
        const pad = 10;
        const boundary = side === 'left' ? arrow.right + pad : arrow.left - pad;
        const yellow = '#fff9c4';
        const targets = Array.from(formEl.querySelectorAll('.diff-header, .diff-row')).filter(el => el.getBoundingClientRect().width);
        if (targets.length === 0) { clearApplicantBand(); return; }
        targets.forEach(el => {
            const r = el.getBoundingClientRect();
            const n = Math.round(boundary - r.left);
            const img = side === 'left'
                ? `linear-gradient(to right, ${yellow} 0, ${yellow} ${n}px, transparent ${n}px)`
                : `linear-gradient(to right, transparent ${n}px, ${yellow} ${n}px)`;
            if (el.dataset.elm2Band === side && el.style.backgroundImage === img) return;
            el.style.backgroundImage = img;
            el.dataset.elm2Band = side;
        });

        // Amber outline around the whole applicant side, from the header row to the last
        // row. Transparent inside, so it never tints the entries.
        if (getComputedStyle(formEl).position === 'static') formEl.style.position = 'relative';
        let outline = document.getElementById('elm2-applicant-outline');
        if (!outline) { outline = document.createElement('div'); outline.id = 'elm2-applicant-outline'; }
        if (outline.parentElement !== formEl) formEl.appendChild(outline);
        const formRect = formEl.getBoundingClientRect();
        const rects = targets.map(el => el.getBoundingClientRect());
        const top = Math.min(...rects.map(r => r.top));
        const bottom = Math.max(...rects.map(r => r.bottom));
        const left = side === 'left' ? Math.min(...rects.map(r => r.left)) : boundary;
        const right = side === 'left' ? boundary : Math.max(...rects.map(r => r.right));
        outline.style.left = (left - formRect.left + formEl.scrollLeft) + 'px';
        outline.style.top = (top - formRect.top + formEl.scrollTop) + 'px';
        outline.style.width = (right - left) + 'px';
        outline.style.height = (bottom - top) + 'px';

        // The applicant row gets an extra highlight over the band and the outline, on the applicant's side only (a darker amber frame and
        // a tint, so the three overlap instead of one hiding the other).
        const appRow = findApplicantRow(side);
        let mark = document.getElementById('elm2-applicant-row-mark');
        const rowRect = appRow && appRow.element.getBoundingClientRect();
        if (!rowRect || !rowRect.width) { if (mark) mark.remove(); return; }
        if (!mark) { mark = document.createElement('div'); mark.id = 'elm2-applicant-row-mark'; }
        if (mark.parentElement !== formEl) formEl.appendChild(mark);
        mark.style.left = (left - formRect.left + formEl.scrollLeft) + 'px';
        mark.style.top = (rowRect.top - formRect.top + formEl.scrollTop) + 'px';
        mark.style.width = (right - left) + 'px';
        mark.style.height = rowRect.height + 'px';
    }
    function annotateRowColors() {
        resetStaleRows();
        if (!CFG.HIGHLIGHT_ROWS) {
            clearPickClasses(document);
            document.querySelectorAll('.diff-row[title]').forEach(el => el.removeAttribute('title'));
            return;
        }
        const label = (side) => (side === 'left' ? 'A' : 'B');
        getDiffRows().forEach(row => {
            const ai = row.element.dataset.elm2AiSide;
            const script = row.element.dataset.elm2ScriptSide;
            const both = !!ai && !!script;
            const agree = both && ai === script;
            const conflict = both && ai !== script;
            // Conflict rows: color the two value buttons by who picked them.
            const btns = row.element.querySelectorAll('.diff-value-button');
            ['left', 'right'].forEach((side, idx) => {
                const btn = btns[idx];
                if (!btn) return;
                btn.classList.toggle('elm2-agree-pick', agree && ai === side);
                btn.classList.toggle('elm2-pick-bolt', conflict && ai === side);
                btn.classList.toggle('elm2-pick-ours', conflict && script === side);
            });
            if (both) {
                row.element.title = 'Our rules suggest Contact ' + label(script) + (row.element.dataset.elm2Rule ? ' (' + row.element.dataset.elm2Rule + ')' : '') + '; Bolt picked Contact ' + label(ai);
            } else {
                row.element.removeAttribute('title');
            }
        });
    }
    // Hover preview: highlights, in blue, what "Use Bolt AI picks" (elm2AiSide) or "Use our
    // picks" (elm2ScriptSide) would select. previewPicks(null) clears it.
    function previewPicks(attr) {
        if (document.body.classList.contains('elm2-blocked')) attr = null; // no preview on blocked entries
        getDiffRows().forEach(row => {
            const el = row.element;
            const side = attr ? el.dataset[attr] : null;
            el.classList.toggle('elm2-preview-row', !!side);
            el.querySelectorAll('.diff-value-button').forEach((b, i) => {
                b.classList.toggle('elm2-preview-pick', !!side && (side === 'left' ? 0 : 1) === i);
            });
        });
        document.body.classList.toggle('elm2-previewing', !!attr);
    }
    function applyAllPicks(sourceAttr) {
        getDiffRows().forEach(row => {
            const side = row.element.dataset[sourceAttr];
            if (side) row.selectSide(side);
        });
        annotateRowColors();
        injectPickComparisonBar();
    }
    // The comparison bar is sticky (see its CSS): its top is the height of the Previous / position / Next bar above it, which is itself
    // pinned at the top of the panel, plus a small gap.
    function markPickBarStuck() {
        const bar = document.getElementById('elm2-pick-compare-bar');
        if (!bar) return;
        const top = parseFloat(bar.style.top);
        bar.classList.toggle('stuck', !!top && bar.getBoundingClientRect().top <= top + 1);
    }
    document.addEventListener('scroll', markPickBarStuck, { capture: true, passive: true }); // scroll events do not bubble; the panel scrolls, not the page
    function pinPickBar(bar) {
        const nav = document.querySelector('.review-queue-nav');
        if (!nav) return; // no Previous / Next bar: nothing to sit under, the CSS default applies
        const top = Math.round((parseFloat(getComputedStyle(nav).top) || 0) + nav.offsetHeight + 8) + 'px';
        if (bar.style.top !== top) bar.style.top = top;
        markPickBarStuck();
    }
    function injectPickComparisonBar() {
        const form = getDiffForm();
        const formEl = form ? form.querySelector('form.diff-form') : null;
        let bar = document.getElementById('elm2-pick-compare-bar');
        if (!formEl) { if (bar) bar.remove(); previewPicks(null); return; }
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'elm2-pick-compare-bar';
            bar.innerHTML = `
                <span id="elm2-pick-compare-count"></span>
                <button type="button" id="elm2-use-ai-btn">Use Bolt AI picks</button>
                <button type="button" id="elm2-use-script-btn">Use our picks</button>
            `;
            const header = formEl.querySelector(':scope > .diff-contacts-header');
            if (header) header.insertAdjacentElement('afterend', bar);
            else formEl.insertBefore(bar, formEl.firstChild);
            [['elm2-use-ai-btn', 'elm2AiSide'], ['elm2-use-script-btn', 'elm2ScriptSide']].forEach(([id, attr]) => {
                const btn = document.getElementById(id);
                btn.addEventListener('click', () => applyAllPicks(attr));
                btn.addEventListener('mouseenter', () => previewPicks(attr));
                btn.addEventListener('focus', () => previewPicks(attr));
                btn.addEventListener('mouseleave', () => previewPicks(null));
                btn.addEventListener('blur', () => previewPicks(null));
            });
        }
        pinPickBar(bar);
        const all = getDiffRows();
        const conflicts = all.filter(r => r.isConflict).length;
        const ours = all.filter(r => r.element.dataset.elm2ScriptSide);
        const both = ours.filter(r => r.element.dataset.elm2AiSide);
        const differing = both.filter(r => r.element.dataset.elm2AiSide !== r.element.dataset.elm2ScriptSide).length;
        const blocked = document.body.classList.contains('elm2-blocked');
        let msg;
        if (blocked) msg = `Blocked entry — no suggestions made (${conflicts} conflicting of ${all.length} fields)`;
        else if (ours.length === 0) msg = `${conflicts} conflicting field(s); our rules had no opinion on any of them`;
        else if (differing > 0) msg = `⚠ ${differing} of ${ours.length} suggestions differ from Bolt's picks (${conflicts} conflicting of ${all.length} fields)`;
        else msg = `Our ${ours.length} suggestion(s) match Bolt's picks (${conflicts} conflicting of ${all.length} fields)`;
        if (!blocked && ours.length > 0 && !autoApplyThisPair) {
            msg += (pairAction() === 'skip' || pairAction() === 'dismiss') ? ' — this pair\'s rating is set to ' + (pairAction() === 'skip' ? 'Skip' : 'Dismiss') + ', so no picks are applied' : CFG.USE_PICKS === 'bolt' ? " — using Bolt's picks" : ' — not auto-applied for this pair';
        }
        document.getElementById('elm2-pick-compare-count').textContent = msg;
        document.getElementById('elm2-use-ai-btn').disabled = both.length === 0;
        document.getElementById('elm2-use-script-btn').disabled = ours.length === 0;
    }


    // Safety net: Dismiss (and Confirm on its "Not a duplicate?" dialog) is a
    // verdict that removes the pair from the queue (it can be undone from Element's history) and must only come from a human, or from AUTO-DISMISS for two different School Ids. Real clicks have
    // isTrusted=true; anything a script fires via .click() is false. Block those
    // in the capture phase (except the ones AUTO-DISMISS makes), and log a stack trace naming whoever tried.
    document.addEventListener('click', (e) => {
        if (e.isTrusted || allowDismissClick) return;
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        const text = btn.textContent.trim().toLowerCase();
        if (!btn.classList.contains('diff-value-button') && !/^(First|Next|Previous|Last) page$/.test(btn.getAttribute('aria-label') || '')) {
            console.log('[elm2] script click on button:', JSON.stringify(btn.textContent.trim() || btn.getAttribute('aria-label') || ''));
        }
        const inNotDupDialog = !!btn.closest('bolt-dialog') && /not a duplicate/i.test(btn.closest('bolt-dialog').textContent);
        if (text === 'dismiss' || (inNotDupDialog && text === 'confirm')) {
            e.stopImmediatePropagation();
            e.preventDefault();
            console.warn('[elm2] BLOCKED a script-generated click on "' + btn.textContent.trim() + '"', new Error().stack);
        }
    }, true);

    // =========================================================
    // AUTO-DISMISS: two clearly different people. Two different School Ids ("Different student IDs"), or two valid birth dates that clearly
    // differ ("Different birth dates": more than 2 digits apart, or more than 18 years apart; not one typo or a day/month swap, and not when a
    // Coyote ID or CAS ID matches). Also a pair whose rating is set to Dismiss ("Rated Low"). The pair is dismissed with that reason: after the
    // countdown dialog (Cancel or Escape stops it), Dismiss is clicked, the reason is typed into the dialog and the dialog's Dismiss is
    // clicked. Not for a pair that is also Forbidden by name (those are only ever skipped), and not when the two IDs are the same number
    // written with and without leading zeros. Setting for the first two: Dismiss different Coyote IDs and birth dates (on by default).
    // =========================================================
    let allowDismissClick = false; // the click guard above lets through only the clicks made here, while this is true
    const dismissOn = () => CFG.DISMISS_ID_MISMATCH;
    function idMismatchToDismiss() {
        const m = isStudentIdMismatch();
        if (!m.mismatch || parseInt(m.leftId, 10) === parseInt(m.rightId, 10)) return null;
        if (isForbiddenEntry().forbidden) return null;
        return m;
    }
    // Birth dates that clearly differ: both valid (a real calendar day, and a believable age for a student: 13 to 100 years, stricter than the score's
    // own check, so a placeholder or a typo'd year is left alone), not one typo or a day/month swap, and more than 2 of the 8 digits different or more
    // than 18 years apart. Never when a Coyote ID or CAS ID matches (that is one student with a wrong date).
    const DOB_DISMISS_DIGITS = 2, DOB_DISMISS_YEARS = 18, DOB_AGE_MIN = 13, DOB_AGE_MAX = 100;
    const dobBelievable = (iso) => { const age = (Date.now() - Date.parse(iso)) / (365.25 * 864e5); return age >= DOB_AGE_MIN && age <= DOB_AGE_MAX; };
    function dobsClearlyDiffer(rating) {
        if (!rating || rating.res.slots['coyote.0'] || rating.res.slots['cas.0']) return false;
        const a = scDate(rating.ev.A.dob), b = scDate(rating.ev.B.dob);
        if (!a || !b || !dobBelievable(a) || !dobBelievable(b) || a === b || scDateTypo(a, b)) return false;
        const x = a.replace(/-/g, ''), y = b.replace(/-/g, '');
        let digits = 0; for (let i = 0; i < 8; i++) if (x[i] !== y[i]) digits++;
        const years = Math.abs(Date.parse(a) - Date.parse(b)) / (365.25 * 864e5);
        return digits > DOB_DISMISS_DIGITS || years > DOB_DISMISS_YEARS;
    }
    // The reason the pair on screen is dismissed, '' when it is not, or 'wait' while the birth dates cannot be read yet (Bolt's overview)
    function dismissReason() {
        if (isForbiddenEntry().forbidden) return '';
        if (idMismatchToDismiss()) return 'Different student IDs';
        const r = currentRating();
        if (!r) return Date.now() - pairFirstSeenAt < SCORE_WAIT_MS ? 'wait' : '';
        return dobsClearlyDiffer(r) ? 'Different birth dates' : '';
    }
    function clickAllowed(btn) { allowDismissClick = true; try { btn.click(); } finally { allowDismissClick = false; } }
    const feedbackBox = () => Array.from(document.querySelectorAll('textarea[formcontrolname="feedback"]')).find(t => t.getClientRects().length) || null;
    // typed the way Angular's form sees it (the value set through the native setter, then an input event)
    function setFeedback(t, text) {
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        t.focus();
        setter.call(t, text);
        t.dispatchEvent(new Event('input', { bubbles: true }));
        t.dispatchEvent(new Event('change', { bubbles: true }));
        t.dispatchEvent(new Event('blur'));
    }
    function dialogDismissButton(t) {
        const box = t.closest('bolt-dialog, mat-dialog-container, [role="dialog"], .cdk-overlay-pane') || document;
        return Array.from(box.querySelectorAll('button')).find(b => /^(dismiss|confirm|submit)$/i.test(b.textContent.trim()) && !b.closest('bolt-stackable-sidebar-header-actions')) || null;
    }
    function cancelAutoDismiss(message) {
        if (!dismissState) return;
        const counting = dismissState.step === 'countdown';
        clearTimeout(dismissState.timer);
        dismissState = null;
        if (counting && message) showMergeNotice(message);
    }
    // The text typed into Element's feedback box. For a pair dismissed by its rating it is our write-up as shown in the card (the verdict, then
    // its paragraphs; Element's box holds 2000 characters), so the history says why; otherwise the short reason.
    function dismissText(st) {
        if (st.rated) {
            const r = currentRating();
            if (r) {
                const text = [r.write.verdict].concat(r.write.paragraphs).join('\n').trim();
                if (text) return text.slice(0, 2000);
            }
        }
        return st.reason;
    }
    // rated: dismissed because its rating is set to Dismiss (reason "Rated Low"), not because the IDs or birth dates differ
    function startAutoDismiss(key, reason, rated) {
        if (dismissState) return;
        dismissState = { key, reason, rated: !!rated, step: 'countdown', timer: null, t0: Date.now() };
        saveRatingNow(); recordPairNow(); // its chips on the list (department: Dismissed), before the pair leaves the queue
        console.log('[elm2] ' + reason + ': dismissing this pair after the countdown (' + CFG.MERGE_COUNTDOWN + ' s; Escape or Cancel stops it)');
        startAutoMerge(key, undefined, reason); // the same countdown dialog as an auto-merge
        if (!document.getElementById('elm2-merge-overlay') || !mergeTimer) { dismissState = null; } // the dialog did not start: nothing is counting
    }
    function stepDismiss() {
        const st = dismissState;
        if (!st) return;
        const next = (ms) => { st.timer = setTimeout(stepDismiss, ms); };
        // andSkip: the dismissal itself failed (no button, the dialog did not open): on to the next pair. A pair that no longer qualifies stays on screen.
        const fail = (why, andSkip) => {
            dismissState = null;
            console.log('[elm2] Auto-dismiss stopped:', why);
            if (!announceStop('the dismissal did not go through (' + why + ').')) showMergeNotice('Auto-dismiss stopped: ' + why, true);
            if (andSkip && getPairKey() === st.key && !feedbackBox()) skipToNext('not dismissed, ' + why, st.rated ? 'Rating' : st.reason === 'Different birth dates' ? 'Birth date' : 'Student ID');
        };
        if (st.step === 'countdown') {
            if (getPairKey() !== st.key) { dismissState = null; return; }
            if (st.rated) { if (pairAction() !== 'dismiss') { fail('the rating is no longer set to Dismiss'); return; } }
            else {
                if (!dismissOn()) { dismissState = null; showMergeNotice('Auto-dismiss cancelled: the Coyote ID / birth date dismissal is off'); return; }
                if (dismissReason() !== st.reason) { fail(st.reason.toLowerCase().replace('different ', 'the ') + ' no longer clearly differ'); return; }
            }
            const btn = getSidebarActionButton('Dismiss');
            if (!btn || btn.disabled) { if (Date.now() - st.t0 < 8000) next(300); else fail('no Dismiss button', true); return; }
            clickAllowed(btn);
            autoRunActive = true; // a dismissal is the script's own doing too
            st.step = 'dialog'; st.t1 = Date.now();
            next(200);
            return;
        }
        if (st.step === 'dialog') {
            const t = feedbackBox();
            if (!t) { if (Date.now() - st.t1 < 5000) next(200); else fail('the Dismiss dialog did not open', true); return; }
            if (!st.text) st.text = dismissText(st);
            if (t.value !== st.text) setFeedback(t, st.text);
            const ok = dialogDismissButton(t);
            if (!ok || ok.disabled) { if (Date.now() - st.t1 < 5000) next(200); else fail('no Dismiss button in the dialog', true); return; }
            recordPairNow(); // recorded as Dismissed before the pair goes
            clickAllowed(ok);
            st.step = 'done'; st.t2 = Date.now();
            console.log('[elm2] Dismissed:', st.reason);
            if (toastsEnabled()) showMergeNotice('Dismiss: ' + st.reason, true);
            next(500);
            return;
        }
        // done: Element normally moves on by itself; a pair still on screen after 4 s is skipped
        if (getPairKey() !== st.key || completionCardVisible()) { dismissState = null; return; }
        if (feedbackBox()) { if (Date.now() - st.t2 < 6000) next(300); else fail('the Dismiss dialog stayed open', true); return; }
        if (Date.now() - st.t2 < 4000) { next(300); return; }
        dismissState = null;
        skipToNext('dismissed, still on screen', 'Dismissed');
    }

    // =========================================================
    // AUTO-MERGE ("When done" = Merge)
    // Merging is permanent, so it only happens after a visible countdown with a Cancel
    // button and a short written overview, and only after a final re-check that the pair
    // is still unblocked, still the same pair, and every conflicting field has a pick.
    // Dismiss is never clicked here (see the click guard and AUTO-DISMISS above).
    // =========================================================
    let mergeTimer = null;
    let mergedPairKey = '';
    // The "Merge: 2/3" toast is worked out at the merge click (the rows are gone afterwards) but only shown
    // once Element's "Merge completed" card is seen, so it never announces a merge that did not happen.
    let pendingMergeToast = null;
    // Toasts ("Merge: 2/3", "Skip: Appeal") follow the Toasts switch, except that they are forced off while every rating is on Skip
    // (a scan) and forced on while any rating is on Merge, Skip or Dismiss, or the Coyote ID / birth date dismissal is on.
    const autoMergeOn = () => RATING_LEVELS.some(r => CFG.ACTIONS[r] === 'merge');
    const toastsForcedOff = () => isScan(CFG.ACTIONS);
    const toastsForcedOn = () => !toastsForcedOff() && (RATING_LEVELS.some(r => CFG.ACTIONS[r] !== 'stop') || CFG.DISMISS_ID_MISMATCH);
    const toastsEnabled = () => !toastsForcedOff() && (toastsForcedOn() || getBoolSetting('elm_outcome_toasts', true));
    // Notices ("Auto-merge cancelled", "Rows per page ...") use the shared toast stack that
    // database-v2.js also uses for its API toast: bottom-left, newest at the bottom.
    function toastStack() {
        let st = document.getElementById('elm2-toast-stack');
        if (!st) { st = document.createElement('div'); st.id = 'elm2-toast-stack'; document.body.appendChild(st); }
        return st;
    }
    function hideMergeBar() {
        document.querySelectorAll('#elm2-toast-stack .elm2-notice').forEach(t => t.remove());
    }
    // keep = true: a short outcome toast ("Skip: Appeal", "Merge: 2/3") that must survive the pair change,
    // whereas ordinary notices are cleared by hideMergeBar() when the pair changes.
    function showMergeNotice(text, keep) {
        const st = toastStack();
        const el = document.createElement('div');
        el.className = 'elm2-toast' + (keep ? ' elm2-result' : ' elm2-notice');
        el.setAttribute('role', 'status');
        el.textContent = text;
        st.appendChild(el);
        requestAnimationFrame(() => el.classList.add('visible'));
        setTimeout(() => { el.classList.remove('visible'); setTimeout(() => el.remove(), 250); }, keep ? 4500 : 6000);
        while (st.children.length > 4) { const old = Array.from(st.children).find(c => !c.classList.contains('elm2-stop')); if (!old) break; old.remove(); }
    }
    // ---- Auto-merge stopped: a system (desktop) notification ----
    // A run is what the script does by itself: a merge, then the next pair, and so on. It is "active" from the first automatic merge click.
    // When it halts on a pair that needs you (rating on Stop, a blocked pair, needs review, no next pair, a dialog), announceStop() sends a
    // system notification that says so and why, and stays until you close it (clicking it brings this tab forward). A run you cancel yourself
    // (Cancel, Escape) is not announced: you know. The browser must allow notifications for this site: it is asked once, from a click
    // (the switch, a rating set to Merge, or the first click on the page while Merge is on). Until it is allowed, or if it is blocked,
    // the notice is shown inside the page instead, so a stop is never silent.
    let autoRunActive = false;
    const canNotify = () => { try { return !!window.Notification; } catch (e) { return false; } };
    function askNotifyPermission() {
        try { if (canNotify() && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* not allowed to ask here: the in-page notice is the fallback */ }
    }
    // the first click on the page while Merge and the notice are on (a click is what lets the browser ask)
    document.addEventListener('click', function askOnce() {
        if (!(CFG.NOTIFY_STOP && autoMergeOn()) || !canNotify()) return;
        document.removeEventListener('click', askOnce, true);
        askNotifyPermission();
    }, true);
    function systemNotify(reason) {
        try {
            if (!canNotify() || Notification.permission !== 'granted') return false;
            const n = new Notification('Auto-merge stopped', { body: reason, tag: 'elm2-auto-merge-stop', renotify: true, requireInteraction: true }); // one at a time, but each stop alerts again (a same-tag notification replaces the last one silently without renotify)
            n.onclick = () => { try { window.focus(); n.close(); } catch (e) {} };
            return n;
        } catch (e) { return false; }
    }
    function showStopNotice(reason) {
        const st = toastStack();
        st.querySelectorAll('.elm2-stop').forEach(t => t.remove()); // one at a time
        const el = document.createElement('div');
        el.className = 'elm2-toast elm2-stop';
        el.setAttribute('role', 'alert');
        const text = document.createElement('div');
        text.className = 'elm2-stop-text';
        const title = document.createElement('strong');
        title.textContent = 'Auto-merge stopped';
        text.appendChild(title);
        text.appendChild(document.createElement('br'));
        text.appendChild(document.createTextNode(reason));
        const close = document.createElement('button');
        close.type = 'button'; close.className = 'elm2-stop-close'; close.setAttribute('aria-label', 'Close'); close.textContent = '×';
        close.addEventListener('click', () => { el.classList.remove('visible'); setTimeout(() => el.remove(), 250); });
        el.appendChild(text); el.appendChild(close);
        st.appendChild(el);
        requestAnimationFrame(() => el.classList.add('visible'));
        return el;
    }
    // Returns true when a notice was sent (the shorter toast the caller would show is then not needed).
    // late = true: the stop is a guess (a merge that is only slow looks like a merge that did not happen), so the notice is taken back
    // by retractLateStop() if the merge then completes after all.
    let lateStop = null;
    function announceStop(reason, late) {
        if (!autoRunActive) return false;
        autoRunActive = false;
        console.log('[elm2] Auto-merge stopped:', reason);
        if (!CFG.NOTIFY_STOP) return false;
        const n = systemNotify(reason), el = n ? null : showStopNotice(reason);
        if (late) lateStop = { n, el };
        return true;
    }
    function retractLateStop() {
        if (!lateStop) return;
        const { n, el } = lateStop;
        lateStop = null;
        try { if (n) n.close(); } catch (e) { /* already closed */ }
        if (el) { el.classList.remove('visible'); setTimeout(() => el.remove(), 250); }
        autoRunActive = true; // the run carries on
        console.log('[elm2] The merge did complete after all: the stop notice was taken back');
    }
    // The countdown itself: a centred dialog over a dimmed page, with a draining ring around the
    // seconds left, a plain-language summary and a Cancel button. The overlay also stops stray
    // clicks while the countdown runs.
    function mergeModal() {
        let ov = document.getElementById('elm2-merge-overlay');
        if (!ov) {
            ov = document.createElement('div');
            ov.id = 'elm2-merge-overlay';
            ov.innerHTML = `
                <div class="elm2-merge-card" role="alertdialog" aria-live="polite" aria-labelledby="elm2-merge-title" aria-describedby="elm2-merge-summary">
                    <div class="elm2-ring">
                        <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="elm2-ring-track" cx="50" cy="50" r="44"></circle><path class="elm2-ring-arc"></path><path class="elm2-ring-fill"></path></svg>
                        <span id="elm2-merge-count"></span>
                        <div class="elm2-lamps" aria-hidden="true"><i></i><i></i><i></i></div>
                    </div>
                    <h2 id="elm2-merge-title">Merging automatically</h2>
                    <div id="elm2-merge-summary"></div>
                    <button type="button" id="elm2-merge-cancel">Cancel</button>
                </div>`;
            document.body.appendChild(ov);
            document.getElementById('elm2-merge-cancel').addEventListener('click', () => { autoRunActive = false; cancelAutoMerge('Auto-merge cancelled'); });
        }
        return ov;
    }
    // The scrim and the dialog belong to the merge panel (the review sidebar), not the whole page:
    // size the overlay to the visible part of that panel, which also centres the card in it.
    function mergePanelRect() {
        const form = getDiffForm();
        const panel = form && (form.closest('elm-review-duplicates-sidebar') || form.closest('bolt-stackable-sidebar') || form.querySelector('form.diff-form') || form);
        let r = panel ? panel.getBoundingClientRect() : null;
        const vw = window.innerWidth, vh = window.innerHeight;
        // an ancestor that is basically the whole page is not "the panel": use the form itself
        if (r && r.width >= vw * 0.95 && r.height >= vh * 0.95 && form) r = form.getBoundingClientRect();
        return r && r.width >= 200 && r.height >= 200 ? r : null;
    }
    function placeMergeOverlay(ov) {
        const r = mergePanelRect();
        const vw = window.innerWidth, vh = window.innerHeight;
        if (!r) { ov.style.inset = '0'; ov.style.left = ov.style.top = ov.style.width = ov.style.height = ''; return; }
        const left = Math.max(r.left, 0), top = Math.max(r.top, 0);
        const right = Math.min(r.right, vw), bottom = Math.min(r.bottom, vh);
        ov.style.inset = 'auto';
        ov.style.left = left + 'px'; ov.style.top = top + 'px';
        ov.style.width = Math.max(0, right - left) + 'px'; ov.style.height = Math.max(0, bottom - top) + 'px';
    }
    // ---- Race lights: a pixel-art kart waits in the shaded strip between the panel and the screen edge
    // (16px in from the edge), boosts at 3 and drives under the panel from 1. The lane is exactly that strip, so the
    // kart is clipped at the panel's edge (which looks like going under it), sits above the page dimming and
    // below the toasts (z-index 9990 < 10002).
    // The driver is the CSUSB coyote in side profile, upright in a go-kart, drawn as pixel art (28 x 29 px, a
    // 1 px dark outline, 7 px wheels at the bottom corners). It is stored as 29 short rows and drawn as one SVG path
    // per colour (runs of pixels), so it is tiny. The drift sparks and the speed lines are
    // drawn on top of it (kartSvg) and recoloured through --c / --c2 by the stage class (c1, c2, c3, go).
    const KART = {
        pal: { d: '#002929', a: '#0042f3', b: '#0084ff', c: '#ceefef', e: '#0000e7', t: '#294a4a', w: '#ffffff', g: '#7b7b7b', h: '#a0a0a0', i: '#b8b8b8', j: '#d0d0d0', u: '#4a6b6b', s: '#e7ad8c' },
        rows: [
            '..............d.............',
            '.........d...dbd............',
            '........ded.dbhd............',
            '.......dehdddbhd............',
            '.......deaaabjjbd...........',
            '.......deaabiwdjd...dd......',
            '.......deaabiwdjddddbdd.....',
            '......deaaaabiijjbbbjbd.....',
            '......deaaaaabidjjjjjjd.....',
            '.......deaaaabiidddwdwd.....',
            '.......deaaaaabiidddddd.....',
            '........deaaaabiiiiwdwd.....',
            '........deaaabhhdddiiid.....',
            '.......dddeaabhhd..ddd......',
            '......dwbbddehhddd..........',
            '.....dcaaabbddddbbdd........',
            '....ddcaaaaabbbeaabdd.......',
            '...dsdceaaaaaaadeeeddd......',
            '...dsdcdeeaaaaaaddd.ddd.....',
            '...dsdccddeeeeddbbbdbbdddd..',
            '.ccdsdccccddddbbaaabaaduuud.',
            '.dddddccccwwwwaaaabaaadddtd.',
            '.ddttddcccccwwaaaaaaadduudd.',
            'ddtggtddddccccaeeeaaaduttudd',
            'dtgtdgtdwddcccedddeedttggtdd',
            'dtgctgtdhwwddddhhhdddtgtdgtd',
            'dtgccgtdhhhwwwwwwwwhdtgctgtd',
            '.dtggtd.dddddddddddd.dtggtd.',
            '..dddd................dddd..'],
        w: 28, h: 29
    };
    const KART_PX = 4, KART_W = KART.w, KART_H = KART.h, KART_PAD_L = 22; // 22 px of room on the left for the sparks and speed lines
    // Drift sparks, in sprite pixels: the centre of each plus-shaped spark (the last number is 1 for the ones left out in
    // the first stage) and, for each wheel, the wave of sparks below. The waves sit on the ground line; their right end is at
    // x = -1 + 6 (rear wheel) and x = 19 + 6 (front wheel), see KART_TRAIL_X.
    const KART_PLUS = [[-2, 22, 1], [-4, 26, 1], [7, 25, 0], [13, 23, 1], [16, 26, 0]];
    // The wheel sparks, twelve frames of 12 x 6 px (O = the outer colour, Y = the inner one; the wheel is at the right end, the wave
    // runs to the left): a low swell that rises, leans left and curls over, then crashes into droplets and spray, and settles again.
    const KART_WAVE = [
        ['............', '............', '......OY....', '......OYY...', '.......OYY..', '......OOOYYY'],
        ['............', '............', '......OY....', '......OYY...', '......OOYY..', '.....OOOOYYY'],
        ['............', '......OY....', '......OYY...', '.....OYYY...', '.....OOYYY..', '....OOOOYYYY'],
        ['............', '.....OOY....', '....OYYYY...', '....OYYYY...', '....OOYYYY..', '...OOOOYYYYY'],
        ['....OO......', '...OOYY.....', '...OYYYY....', '....OYYYY...', '....OOYYYY..', '...OOOOYYYYY'],
        ['..OOOO......', '..OOYYYO....', '..OYYYYY....', '....OYYYY...', '....OOYYYY..', '..OOOOOYYYYY'],
        ['.OOOO.......', 'OOYYYO......', '..OYYYYY....', '....OYYYY...', '....OOYYYY..', '..OOOOOYYYYY'],
        ['.OO..OO.....', 'OO.YY.O.....', '..OY.YYY....', '....OYYYY...', '....OOYYYY..', '..OOOOOYYYYY'],
        ['O..O........', '.O..Y.......', '..O....OY...', '....O.OYY...', '.....OOYYY..', '...OOOOYYYYY'],
        ['............', '.O..........', '..O.....Y...', '...O..OYY...', '....OOOYYY..', '..OOOOOYYYYY'],
        ['............', 'O...........', '...O........', '.O...O......', '..O..OO.Y...', '.OO.OOOOYYYY'],
        ['............', '............', '............', '...O..O.....', '.....OOYY...', '....OOOOOYYY']];
    const KART_WAVE_STEP = 0.04; // seconds a frame (12 frames = the .48 s of the animation)
    const KART_WAVE_CLIP = [3, 1, 0]; // by stage: the first row and column used (the first stage is small, the third uses it all)
    const KART_TRAIL_X = [-1, 19], KART_GROUND = 29; // the row under the wheels
    // One speed line, 11 frames of 1 px, in a field 50 px wide (the 22 px behind the kart plus the 28 px of the sprite): it grows out of the right
    // edge (1, 2, 4, 6, 10, 17 px), slides left in bigger and bigger steps while it shrinks (10, 6, 4, 2, 1 px) and dies away. Taken from a drawn picture:
    // a digit is how strong the pixel is, 9 for the middle of the line, 7 for its lighter ends; . is empty.
    const KART_STREAK = [
        '.................................................7',
        '...............................................77.',
        '............................................7997..',
        '........................................799997....',
        '..................................7999999997......',
        '.......................79999999999999997..........',
        '...................7999999997.....................',
        '..............799997..............................',
        '.........7997.....................................',
        '....77............................................',
        '7.................................................'];
    const KART_STREAK_STEP = 0.04; // seconds a frame (11 frames = the .44 s of the animation)
    const KART_TONGUE = [[0, 1, 2, 1], [1, 2, 3, 1], [1, 3, 4, 2]]; // how far the fire licks out to the left of a wave row (at most 2), by stage
    // The border of a tyre as a circle 8 px across, 20 pixels in order round it (clockwise), relative to the wheel's top-left corner; both wheels are
    // 8 px wide and 8 px tall (rows 21 to 28), the rear one starting at x = 0 and the front one at x = 20. While the kart drives off a pink arc runs round it.
    const KART_RIM = [[2, 0], [3, 0], [4, 0], [5, 0], [6, 1], [7, 2], [7, 3], [7, 4], [7, 5], [6, 6], [5, 7], [4, 7], [3, 7], [2, 7], [1, 6], [0, 5], [0, 4], [0, 3], [0, 2], [1, 1]];
    const KART_RIM_X = [0, 20], KART_RIM_Y = 21;
    // wheel glints: two diagonal pairs of rim pixels that swap, so the wheels look like they turn
    const KART_GLINTS = [[[3, 23], [4, 27], [23, 24], [24, 27]], [[5, 24], [2, 26], [25, 25], [22, 26]]];
    function kartSvg() {
        const runs = {};
        KART.rows.forEach((r, y) => { let x = 0; while (x < r.length) { const c = r[x]; if (c === '.') { x++; continue; } let e = x; while (e < r.length && r[e] === c) e++; runs[c] = (runs[c] || '') + 'M' + x + ' ' + y + 'h' + (e - x) + 'v1h-' + (e - x) + 'z'; x = e; } });
        const body = Object.keys(runs).map(c => `<path fill="${KART.pal[c]}" d="${runs[c]}"/>`).join('');
        const px = (x, y) => 'M' + x + ' ' + y + 'h1v1h-1z';
        const plus = ([x, y, extra], i) => `<g class="pl p${i}${extra ? ' x' : ''}"><path class="so pa" d="${px(x, y - 1) + px(x - 1, y) + px(x + 1, y) + px(x, y + 1)}"/><path class="sy" d="${px(x, y)}"/></g>`;
        // one frame of the wave at one wheel; while it swells and curls (frames 0 to 7) tongues of fire lick out of the left edge of every row
        // (TONGUE[stage][(frame + 2 * row) % 4] px, at most 2, the second paler), a different length on every row and frame
        const wavePx = (f, stage, ox) => {
            const lo = KART_WAVE_CLIP[stage - 1];
            let o = '', y2 = '', near = '', far = '';
            KART_WAVE[f].forEach((r, ro) => {
                if (ro < lo) return;
                [...r].forEach((ch, c) => {
                    if (ch === '.' || c < lo) return;
                    if (ch === 'O') o += px(ox + c - 6, KART_GROUND - 6 + ro); else y2 += px(ox + c - 6, KART_GROUND - 6 + ro);
                });
                const first = r.search(/[^.]/);
                if (f > 7 || first < lo) return;
                const len = Math.min(2, KART_TONGUE[stage - 1][(f + 2 * ro) % 4]);
                for (let k = 1; k <= len && first - k >= 0; k++) { const d = px(ox + first - k - 6, KART_GROUND - 6 + ro); if (k > 1) far += d; else near += d; }
            });
            return `<path class="so" d="${o}"/><path class="sy" d="${y2}"/><path class="so" d="${near}"/><path class="so tip" d="${far}"/>`;
        };
        const glints = (g) => `<path fill="#ceefef" d="${g.map(([x, y]) => px(x, y)).join('')}"/>`;
        // the pink tyre borders (only while driving off): the whole circle is a half-strength pink and two brighter arcs 6 px long, on opposite sides, run round it, 2 px a step,
        // a step a frame of 0.04 s, so a lap takes the 10 steps (0.4 s); both wheels turn together
        const n = KART_RIM.length, rimSteps = n / 2;
        const rims = '<g class="rims">' + KART_RIM_X.map(wx => {
            const at = (i) => { const [x, y] = KART_RIM[((i % n) + n) % n]; return px(wx + x, KART_RIM_Y + y); };
            return `<path fill-opacity=".5" d="${KART_RIM.map((_, i) => at(i)).join('')}"/>` + Array.from({ length: rimSteps }, (_, k) => {
                const h = 2 * k;
                return `<g class="rim" style="animation-delay:${(-(rimSteps - k) * KART_STREAK_STEP).toFixed(2)}s">` + [1, 0.8, 0.6, 0.4, 0.25, 0.12].map((a, d) => `<path fill-opacity="${a}" d="${at(h - d) + at(h + n / 2 - d)}"/>`).join('') + '</g>'; // two arcs, on opposite sides of the tyre
            }).join('');
        }).join('') + '</g>';
        const hubs = `<g class="hubA">${glints(KART_GLINTS[0])}</g><g class="hubB">${glints(KART_GLINTS[1])}</g>`;
        // the sparks: a wave at each wheel (one size per stage) and five plus-shaped sparks; the colour comes from the stage
        const sparks = [1, 2, 3].map(st => `<g class="tr t${st}">${KART_WAVE.map((_, f) => `<g class="wv" style="animation-delay:${(-(KART_WAVE.length - f) * KART_WAVE_STEP).toFixed(2)}s">${KART_TRAIL_X.map(ox => wavePx(f, st, ox)).join('')}</g>`).join('')}</g>`).join('') + KART_PLUS.map(plus).join('');
        // the speed lines are finer than the sprite: a picture pixel is 1 sprite pixel wide but only a quarter of one tall (1 screen px at the usual
        // 4x), so a line is a thin hairline with soft rows above and below it, not a chunky band.
        // the speed lines (only while driving off): six lines, each the 11 frames of KART_STREAK, 1 px tall, all across the same 50 px (the field's left edge
        // is x = -22, its right edge the right edge of the sprite); they differ only in their row and in when they start. Two are behind the kart, four
        // in front. [row, start in frames]
        const streak = ([y, start]) => KART_STREAK.map((row, k) => {
            const by = {};
            [...row].forEach((ch, c) => { if (ch !== '.') by[ch] = (by[ch] || '') + px(c - KART_PAD_L, y); });
            const delay = -(KART_STREAK.length - (start + k) % KART_STREAK.length) * KART_STREAK_STEP; // frame k shows when (time - start) is in its slot
            return `<g class="sk" style="animation-delay:${delay.toFixed(2)}s">` + Object.keys(by).map(a => `<path fill-opacity="${(a / 9).toFixed(2)}" d="${by[a]}"/>`).join('') + '</g>';
        }).join('');
        const linesBehind = '<g class="lines">' + [[13, 4], [21, 8]].map(streak).join('') + '</g>';
        const lines = '<g class="lines">' + [[4, 0], [9, 6], [17, 2], [26, 9]].map(streak).join('') + '</g>';
        return `<svg viewBox="-${KART_PAD_L} 0 ${KART_W + KART_PAD_L} ${KART_H}" width="${(KART_W + KART_PAD_L) * KART_PX}" height="${KART_H * KART_PX}" shape-rendering="crispEdges">` +
            linesBehind + body + hubs + rims + `<g class="sparks">${sparks}</g>` + lines + '</svg>';
    }
    function removeKartLane() {
        const lane = document.getElementById('elm2-kart-lane');
        if (lane) lane.remove();
    }
    function buildKartLane() {
        removeKartLane();
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
        const r = mergePanelRect();
        if (!r) return null;
        const vw = window.innerWidth, pad = 40, bodyW = KART_W * KART_PX, boxW = (KART_W + KART_PAD_L) * KART_PX;
        const leftGutter = r.left, rightGutter = vw - r.right;
        const onLeft = leftGutter >= rightGutter;
        const laneW = Math.max(leftGutter, rightGutter);
        if (laneW < bodyW + pad * 2) return null; // not enough room in the strip
        const lane = document.createElement('div');
        lane.id = 'elm2-kart-lane';
        lane.style.left = (onLeft ? 0 : r.right) + 'px';
        lane.style.width = laneW + 'px';
        const kart = document.createElement('div');
        kart.className = 'elm2-kart' + (onLeft ? '' : ' flip');
        kart.innerHTML = kartSvg();
        // the wheels touch the bottom edge of the screen; the body starts `pad` px in from the screen edge
        const left = onLeft ? pad - KART_PAD_L * KART_PX : laneW - pad - bodyW;
        kart.style.left = left + 'px';
        kart.style.bottom = '0';
        lane.appendChild(kart);
        document.body.appendChild(lane);
        // far enough to be completely under the panel, speed lines included (the lane clips at its edge)
        kart._dist = onLeft ? laneW - left : -(left + boxW);
        return kart;
    }
    // Mario Kart start: the kart charges while the lights count down, like a drift mini-turbo (drift sparks that grow
    // with each stage: blue at 3, orange and yellow at 2, pink at 1), the same single shake for each colour; it stays put
    // until the lights go green, then drives off under the panel with pink speed lines.
    function chargeKart(kart, stage) {
        if (!kart || !kart.isConnected) return;
        kart.classList.remove('c1', 'c2', 'c3');
        kart.classList.add('c' + stage);
        // the same single shake (a quick nudge forward and back) for each colour
        if (kart._shake) kart._shake.cancel();
        const a = 4 * (kart.classList.contains('flip') ? -1 : 1);
        const at = (x) => ({ transform: 'translateX(' + x + 'px)', easing: 'steps(1, end)' });
        kart._shake = kart.animate([at(0), at(a), at(-a / 2), at(0)], { duration: 320 });
    }
    function driveKart(kart, ms) {
        if (!kart || !kart.isConnected) return;
        kart.classList.add('go');
        if (kart._shake) kart._shake.cancel();
        kart.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + kart._dist + 'px)' }], { duration: ms, easing: 'cubic-bezier(.55, 0, 1, .55)', fill: 'forwards' });
    }
    function hideMergeModal() {
        removeKartLane();
        const ov = document.getElementById('elm2-merge-overlay');
        if (ov) ov.classList.remove('visible');
    }
    function cancelAutoMerge(message) {
        const wasRunning = !!mergeTimer;
        // a dismiss countdown is cancelled the same way (the Cancel button, Escape, a pair change)
        if (dismissState && dismissState.step === 'countdown') { clearTimeout(dismissState.timer); dismissState = null; if (message) message = 'Auto-dismiss cancelled'; }
        clearInterval(mergeTimer); clearTimeout(mergeTimer);
        mergeTimer = null;
        hideMergeModal();
        hideMergeBar();
        if (wasRunning && message) showMergeNotice(message);
    }
    // The auto-merge brief: who, Bolt's score, how often the script agrees with Bolt, and what it
    // chose over Bolt. Built from DOM nodes (no HTML strings, so contact names are never parsed as markup).
    // How the script's picks compare with Bolt's on the pair on screen (also the source of the "Merge: 2/3" toast).
    function mergeStats() {
        const rows = getDiffRows().filter(r => r.isConflict);
        const picks = rows.filter(r => r.element.dataset.elm2ScriptSide && r.element.dataset.elm2AiSide);
        const over = picks.filter(r => r.element.dataset.elm2ScriptSide !== r.element.dataset.elm2AiSide);
        return { picks, over, total: picks.length, agree: picks.length - over.length, applicant: leadKind() ? leadLabel() : '' };
    }
    // The same comparison as a short line for the database's "Script vs Bolt" column, in the words of the
    // auto-merge brief: "2/3 agree · script chose 1 over Bolt: Email, Address", "Applicant · script chose 1 over
    // Bolt: Address", "3/3 agree". Empty when the script made no picks (unless fallback is given).
    function choiceSummary(fallback) {
        const { picks, over, applicant } = mergeStats();
        if (picks.length === 0) return applicant || (fallback || '');
        const ours = CFG.USE_PICKS === 'ours';
        let out = applicant ? applicant : (picks.length - over.length) + '/' + picks.length + ' agree';
        if (over.length) {
            const labels = Array.from(new Set(over.map(r => r.label).filter(Boolean)));
            out += ' \u00b7 ' + (ours ? 'script' : 'Bolt') + ' chose ' + over.length + ' over ' + (ours ? 'Bolt' : 'script') +
                (labels.length ? ': ' + labels.slice(0, 4).join(', ') + (labels.length > 4 ? ' +' + (labels.length - 4) + ' more' : '') : '');
        }
        return out;
    }
    // The summary of the dismiss countdown: who, and why they are two different people.
    function renderDismissBrief(box, reason) {
        const line = (cls, t) => { const d = document.createElement('div'); d.className = 'brief-line ' + (cls || ''); d.textContent = t; box.appendChild(d); return d; };
        box.textContent = '';
        const names = getContactNames().filter(Boolean);
        line('brief-names', names.length === 2 ? names.join(' | ') : 'These two contacts');
        const l = line('', 'Reason: ');
        const b = document.createElement('b'); b.textContent = reason; l.appendChild(b);
        if (reason === 'Different birth dates') { // the dates it went by, so they can be checked at a glance
            const r = currentRating();
            if (r) line('', 'Birth dates read: ' + (scDate(r.ev.A.dob) || '?') + ' and ' + (scDate(r.ev.B.dob) || '?'));
        }
        line('', dismissState && dismissState.rated ? 'This rating is set to Dismiss, so the pair is dismissed, not merged. Our write-up is entered as the reason. A dismissal can be undone from the history.'
            : 'They are two different people, so the pair is dismissed, not merged. A dismissal can be undone from the history.');
    }
    function renderMergeBrief(box) {
        const line = (cls) => { const d = document.createElement('div'); d.className = 'brief-line ' + (cls || ''); box.appendChild(d); return d; };
        const text = (parent, t) => parent.appendChild(document.createTextNode(t));
        const strong = (parent, t, cls) => { const b = document.createElement('b'); if (cls) b.className = cls; b.textContent = t; parent.appendChild(b); };
        box.textContent = '';
        const names = getContactNames().filter(Boolean);
        text(line('brief-names'), names.length === 2 ? names.join(' | ') : 'These two contacts');
        const score = getScoreChipLevel(), bolt = getBoltChipLevel();
        if (score) {
            const l = line();
            text(l, 'Rating: ');
            strong(l, WRITE_LEVEL[score] || score, 'brief-score brief-score-' + score);
            if (bolt && bolt !== score) text(l, ' (Bolt: ' + bolt.charAt(0).toUpperCase() + bolt.slice(1) + ')');
        }
        const { picks, over } = mergeStats();
        if (picks.length === 0) { text(line(), "No script picks; Bolt's picks stand."); return; }
        const agree = line();
        text(agree, 'Script agrees with ');
        strong(agree, (picks.length - over.length) + '/' + picks.length);
        if (over.length === 0) return;
        const l = line();
        const ours = CFG.USE_PICKS === 'ours';
        const applicant = leadKind() ? leadLabel() : '';
        if (applicant) {
            text(l, 'Script found ');
            strong(l, applicant === 'Coyote ID' ? 'a Coyote ID on one side' : 'applicant');
            if (ours) { text(l, ' and chose '); strong(l, String(over.length)); text(l, ' over Bolt.'); }
            else text(l, ' but Bolt chose instead.');
            return;
        }
        text(l, ours ? 'Script chose ' : 'Bolt chose ');
        strong(l, String(over.length));
        text(l, ours ? ' over Bolt: ' : ' over script: ');
        const labels = Array.from(new Set(over.map(r => r.label).filter(Boolean)));
        text(l, labels.slice(0, 4).join(', ') + (labels.length > 4 ? ' +' + (labels.length - 4) + ' more' : ''));
    }
    // Final gate before the merge click. Returns { ok, reason }.
    function mergeReadiness(key) {
        if (getPairKey() !== key) return { ok: false, reason: 'the pair changed' };
        if (getAllBlockers().length > 0) return { ok: false, reason: 'the pair is blocked' };
        // A conflicting row with no selected side (Bolt left it blank and a rule applied but could not
        // decide) means a human has to look: the pair is not merged.
        const unresolved = getDiffRows().filter(r => r.isConflict && !r.nativeSide && !r.otherSelected);
        if (unresolved.length > 0) {
            unresolved.forEach(r => console.log('[elm2] Needs review:', r.label || '(unnamed)')); // the field only: its values stay out of the console
            const fields = Array.from(new Set(unresolved.map(r => r.label || '(unnamed)')));
            return { ok: false, reason: unresolved.length + ' field(s) need review (' + fields.join(', ') + ')', review: fields.slice(0, 3).join(', ') + (fields.length > 3 ? ' +' + (fields.length - 3) : '') };
        }
        const btn = getSidebarActionButton('Merge Contacts');
        if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') return { ok: false, reason: 'the Merge Contacts button is unavailable' };
        return { ok: true, btn };
    }
    const BTN_WAIT_MS = 8000; // the Merge Contacts button can be disabled for a moment while Element loads the pair
    const btnUnavailable = (r) => !r.ok && r.reason === 'the Merge Contacts button is unavailable';
    // dismissReason (a string): the same dialog counts down to a Dismiss instead of a merge (see AUTO-DISMISS), with that reason in it.
    function startAutoMerge(key, since, dismissReason) {
        const dismissing = !!dismissReason;
        if ((!dismissing && mergedPairKey === key) || getPairKey() !== key) return;
        if (dismissing) { clearInterval(mergeTimer); clearTimeout(mergeTimer); mergeTimer = null; hideMergeModal(); hideMergeBar(); } // not cancelAutoMerge(): that would cancel the dismiss that is starting
        else cancelAutoMerge();
        // Do not count down to a merge that the final check would refuse anyway.
        const pre = dismissing ? { ok: true } : mergeReadiness(key);
        since = since || Date.now();
        if (btnUnavailable(pre) && Date.now() - since < BTN_WAIT_MS) { setTimeout(() => startAutoMerge(key, since), 500); return; }
        if (!pre.ok) {
            console.log('[elm2] Auto-merge not started:', pre.reason);
            if (pre.reason === 'the pair changed') return;
            // A pair that needs a human is never skipped: it stays on screen.
            if (pre.review) { if (!announceStop('this pair needs review (' + pre.review + ').')) showMergeNotice('Not merged: needs review (' + pre.review + ')', true); return; } // needs a human: stays on screen
            skipToNext('not merged, ' + pre.reason);
            return;
        }
        const ov = mergeModal();
        hideMergeBar();
        const total = CFG.MERGE_COUNTDOWN;
        let left = total;
        // The setting is the whole wait: the numbers step once a second and the merge is clicked the instant
        // they reach 0; the green state shows at that moment and the dialog lingers a little (LINGER) after
        // the click purely so it can be seen. The race lights are the exception: their green "GO" holds for
        // RACE_GO before the click, and its lamp steps are shortened to match (the whole style still takes
        // exactly the setting, 4 s).
        const LINGER = 450;
        const RACE_GO = 300;
        const card = ov.querySelector('.elm2-merge-card');
        const arc = ov.querySelector('.elm2-ring-arc');
        const fill = ov.querySelector('.elm2-ring-fill');
        fill.style.transition = 'none';
        arc.style.transition = 'none';
        ov.querySelector('.elm2-ring-track').style.transition = 'none';
        card.classList.remove('done', 'fired');
        const race = !dismissing && CFG.COUNTDOWN_STYLE === 'race';
        const TICK = race ? (total * 1000 - RACE_GO) / total : 1000; // race: 4 steps of 925 ms + 300 ms GO = 4 s
        card.classList.toggle('race', race);
        const lamps = Array.from(ov.querySelectorAll('.elm2-lamps i'));
        removeKartLane();
        let kart = null;
        const setLamps = () => lamps.forEach((l, i) => {
            // red lamps at 3, 2, 1 seconds left; all green at 0
            l.className = left <= 0 ? 'green' : (i < Math.max(0, 4 - left) ? 'red' : '');
        });
        document.getElementById('elm2-merge-title').textContent = dismissing ? 'Dismissing automatically' : race ? 'Get ready…' : 'Merging automatically';
        if (dismissing) renderDismissBrief(document.getElementById('elm2-merge-summary'), dismissReason);
        else renderMergeBrief(document.getElementById('elm2-merge-summary'));
        // The ring drains one step per second, in time with the number: the arc starts at 12 o'clock
        // and its far end walks back counter-clockwise. A round line cap pokes half a stroke past
        // the end of its dash, which made the end bit sit visibly left of its mark (6 o'clock at half
        // time), so the dash is pulled in by one cap radius at each end and the rounded tips land
        // exactly on the marks. At 0 it fills completely (and turns green).
        // The ring is Material 3 Expressive's wavy circular progress: the progress arc and the green fill are
        // the same sine-wave curve around the circle (WAVES crests, amplitude AMP) and the waves travel
        // around it while the countdown runs. Dash lengths are measured on that curve (C).
        const WAVES = 12, AMP = 2.2, RAD = 44, PTS = 360;
        const wavy = (phase, dir) => {
            let d = '';
            for (let k = 0; k <= PTS; k++) {
                const th = dir * k * 2 * Math.PI / PTS;
                const r = RAD + AMP * Math.sin(WAVES * th + phase);
                d += (k ? 'L' : 'M') + (50 + r * Math.cos(th)).toFixed(2) + ' ' + (50 + r * Math.sin(th)).toFixed(2);
            }
            return d;
        };
        const waveLength = () => {
            let len = 0, px = 0, py = 0;
            for (let k = 0; k <= PTS; k++) {
                const th = k * 2 * Math.PI / PTS, r = RAD + AMP * Math.sin(WAVES * th);
                const x = 50 + r * Math.cos(th), y = 50 + r * Math.sin(th);
                if (k) len += Math.hypot(x - px, y - py);
                px = x; py = y;
            }
            return len;
        };
        const C = waveLength();
        const CAP = 3; // stroke-width 6 -> cap radius 3, in viewBox units
        let wavePhase = 0;
        const drawWaves = () => { arc.setAttribute('d', wavy(wavePhase, 1)); fill.setAttribute('d', wavy(wavePhase, -1)); };
        drawWaves();
        const waveId = (ov._waveId = (ov._waveId || 0) + 1);
        if (!race && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
            let last = performance.now();
            const loop = (now) => {
                if (ov._waveId !== waveId || !ov.classList.contains('visible')) return;
                wavePhase -= (now - last) / 1000 * 2.6;
                last = now;
                drawWaves();
                requestAnimationFrame(loop);
            };
            requestAnimationFrame(loop);
        }
        fill.style.strokeDasharray = '0.01 ' + C;
        // Like Material 3 Expressive's wavy circular progress, the track is a plain circle drawn only where the
        // wave is not, with a small gap (GAP, between the rounded tips) at each junction.
        const track = ov.querySelector('.elm2-ring-track');
        const CIRCLE = 2 * Math.PI * RAD, GAP = 3.5;
        const setTrack = (frac) => {
            const end = CIRCLE - GAP - CAP;
            const start = Math.min(end - 0.01, frac * CIRCLE + GAP + CAP);
            track.style.strokeDasharray = Math.max(0.01, end - start) + ' ' + CIRCLE;
            track.style.strokeDashoffset = String(-start);
            track.style.opacity = frac >= 1 || end - start < 0.5 ? '0' : '1';
        };
        const setArc = (frac) => {
            setTrack(frac);
            if (frac >= 1) { arc.style.strokeDasharray = C + ' ' + C; arc.style.strokeDashoffset = '0'; return; }
            arc.style.strokeDasharray = Math.max(0.01, C * frac - 2 * CAP) + ' ' + C;
            arc.style.strokeDashoffset = String(-CAP);
        };
        const render = () => {
            const count = document.getElementById('elm2-merge-count');
            count.textContent = String(left);
            // each new number eases in (scale + fade) while the ring eases down one step
            count.style.animation = 'none';
            void count.getBoundingClientRect();
            count.style.animation = 'elm2-count-in .5s cubic-bezier(.05, .7, .1, 1)';
            if (left > 0) setArc(left / total);
            if (race) setLamps();
            if (race && left === 3) chargeKart(kart, 1);
            if (race && left === 2) chargeKart(kart, 2);
            if (race && left === 1) chargeKart(kart, 3);
        };
        setArc(1);
        void arc.getBoundingClientRect();
        arc.style.transition = '';
        fill.style.transition = '';
        track.style.transition = '';
        render();
        placeMergeOverlay(ov);
        ov.classList.add('visible');
        if (race) kart = buildKartLane();
        // Final gate, then the merge click itself. Returns false when the pair is not mergeable.
        const stop = (ready) => {
            hideMergeModal();
            console.log('[elm2] Auto-merge not done:', ready.reason);
            if (ready.reason === 'the pair changed') return;
            if (ready.review) { if (!announceStop('this pair needs review (' + ready.review + ').')) showMergeNotice('Not merged: needs review (' + ready.review + ')', true); return; } // needs a human: stays on screen
            skipToNext('not merged, ' + ready.reason);
        };
        // The pair is recorded in the database (its department chip on the list) and its rating saved (its score chip) before the
        // click: after the merge the form is gone and neither can be done. Waits at most SCORE_WAIT_MS (4 s), then merges anyway.
        // The wait is held in mergeTimer, so Escape still cancels it, and the pair is checked again before the click.
        const fire = (btn, since) => {
            const t0 = since || Date.now();
            if (getPairKey() !== key) { cancelAutoMerge(); return; }
            if (since) { const again = mergeReadiness(key); if (!again.ok) { stop(again); return; } btn = again.btn; }
            const rec = recordPairNow(), unsaved = saveRatingNow();
            if (((rec.handled && !rec.recorded) || unsaved) && Date.now() - t0 < SCORE_WAIT_MS) { mergeTimer = setTimeout(() => { mergeTimer = null; fire(btn, t0); }, 250); return; }
            card.classList.add('fired');
            mergedPairKey = key;
            console.log('[elm2] Auto-merging pair');
            autoRunActive = true;
            btn.click();
            setTimeout(hideMergeModal, LINGER);
            // Watchdog: a merge shows a "Merge completed" card, but Element can take a while to finish one. Nothing is announced while the pair
            // is still the one on screen and nothing is wrong: a dialog that stays open for 6 s is announced ("Element is asking something");
            // with no dialog and no card the merge gets 30 s before it is called stuck. If it completes after that, the notice is taken back.
            const w0 = Date.now();
            const watch = setInterval(() => {
                if (getPairKey() !== key || completionCardVisible()) { clearInterval(watch); return; }
                const dlg = document.querySelector('bolt-dialog');
                const waited = Date.now() - w0;
                if (!(dlg ? waited >= 6000 : waited >= 30000)) return;
                clearInterval(watch);
                console.log('[elm2] Merge Contacts clicked but no "Merge completed" card;', dlg ? 'dialog open: ' + dlg.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) : 'no dialog open');
                if (!announceStop(dlg ? 'Element is asking something (see the dialog).' : 'no "Merge completed" card appeared after 30 s.', true)) showMergeNotice(dlg ? 'Auto-merge stopped: Element is asking something (see the dialog)' : 'Auto-merge stopped: no "Merge completed" card after 30 s', true);
            }, 500);
        };
        // At 0 the button was still disabled: hold the dialog and check again until it is enabled (or BTN_WAIT_MS pass).
        const waitForButton = () => {
            const t0 = Date.now();
            document.getElementById('elm2-merge-title').textContent = 'Waiting for Merge Contacts…';
            mergeTimer = setInterval(() => {
                if (getPairKey() !== key) { cancelAutoMerge(); return; }
                const r = mergeReadiness(key);
                if (btnUnavailable(r) && Date.now() - t0 < BTN_WAIT_MS) return;
                clearInterval(mergeTimer); mergeTimer = null;
                if (!r.ok) { stop(r); return; }
                card.classList.add('done');
                document.getElementById('elm2-merge-title').textContent = 'Merging…';
                fire(r.btn);
            }, 300);
        };
        mergeTimer = setInterval(() => {
            if (getPairKey() !== key) { cancelAutoMerge(); return; }
            placeMergeOverlay(ov); // follows the panel if the window is resized or scrolled
            left--;
            if (left > 0) { render(); return; }
            clearInterval(mergeTimer);
            mergeTimer = null;
            if (dismissing) { // 0: the ring goes green and Dismiss is clicked (the dialog lingers a moment, as after a merge)
                card.classList.add('done');
                fill.style.strokeDasharray = C + ' ' + C;
                document.getElementById('elm2-merge-title').textContent = 'Dismissing…';
                render();
                setTimeout(hideMergeModal, LINGER);
                if (dismissState) { dismissState.t0 = Date.now(); stepDismiss(); }
                return;
            }
            const ready = mergeReadiness(key);
            if (btnUnavailable(ready)) { waitForButton(); return; }
            if (!ready.ok) { stop(ready); return; }
            // 0: the ring (or lamps) goes green; the merge is clicked right away (race lights: after RACE_GO).
            card.classList.add('done');
            fill.style.strokeDasharray = C + ' ' + C;
            if (race) driveKart(kart, 700); // green: GO
            document.getElementById('elm2-merge-title').textContent = race ? 'GO!' : 'Merging…';
            render();
            if (!race) { fire(ready.btn); return; }
            mergeTimer = setTimeout(() => {
                mergeTimer = null;
                const again = mergeReadiness(key);
                if (!again.ok) { stop(again); return; }
                fire(again.btn);
            }, RACE_GO);
        }, TICK);
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mergeTimer) { autoRunActive = false; cancelAutoMerge('Auto-merge cancelled'); } });

    // =========================================================
    // MAIN AUTOMATION LOOP
    //
    // Each pair: blockers -> (skip or stop) -> apply picks per "Use picks from" if the pair is
    // inside the slider range -> optional auto-merge (cancel window above).
    // =========================================================
    // True while the review form was off screen (for example behind the "Merge completed" card). The
    // pair that shows up next is a new one even if its key (names + queue position) matches the last:
    // a merge removes a pair from the queue, so the next pair can land on the same position, and
    // duplicates usually share their names.
    let formWasAbsent = false;
    // Element451's "Hide matching items" switch leaves only the rows that differ on the page, so a keyword (appeal, test), a School ID,
    // a department marker or any field that matches would go unseen. For each new pair the script turns the rows on, reads every row
    // into a snapshot, and puts the switch back the way it was. The score, the blocker checks and the department check read the
    // snapshot together with the rows on screen (getCheckRows). Nothing is decided about a pair until its rows have been read.
    const hideMatchingBtn = () => document.querySelector('bolt-slide-toggle.hide-matching-items-toggle button[role="switch"], bolt-slide-toggle.hide-matching-items-toggle button.mdc-switch');
    // aria-checked says it when the switch has it (it is what a screen reader hears); the selected class only when it has not
    const isHidingMatches = (btn) => btn.hasAttribute('aria-checked') ? btn.getAttribute('aria-checked') === 'true' : btn.classList.contains('mdc-switch--selected');
    const rowRecord = (r) => ({ key: r.key, label: r.label, values: r.values.map(v => ({ textContent: v.textContent })), textContent: r.textContent, isConflict: r.isConflict, element: null });
    let rowSnapshot = { pair: '', rows: [] };
    const peek = { pair: '', phase: 'done', wasHiding: false, since: 0, before: 0, clicked: 0, tries: 0, opened: 0, owed: false, warned: false };
    // The rows on screen plus the ones the snapshot holds that are hidden right now (same order: the live rows first)
    function getCheckRows() {
        const live = getDiffRows();
        if (rowSnapshot.pair !== getPairKey() || !rowSnapshot.rows.length) return live;
        const seen = new Set(live.map(r => r.key));
        return live.concat(rowSnapshot.rows.filter(r => !seen.has(r.key)));
    }
    const switchState = (btn) => 'aria-checked=' + btn.getAttribute('aria-checked') + ', class="' + btn.className + '"';
    // Puts the switch back on after the rows were read. Kept apart from the pair, so that the page re-rendering (a moment with no
    // contact names, a different pair key) cannot leave the switch off: it runs first on every tick, and clicks again if the switch has
    // not changed. True when nothing is owed any more.
    function restoreOwedSwitch() {
        if (!peek.owed) return true;
        const btn = hideMatchingBtn();
        if (!btn) { peek.owed = false; return true; } // the switch is gone: the page has reset it
        if (isHidingMatches(btn)) { console.log('[elm2] Matching rows: switch is back on (' + switchState(btn) + ')'); peek.owed = false; return true; }
        const now = Date.now();
        if (now - peek.clicked < 800) return false;
        if (++peek.tries > 6) { console.log('[elm2] Matching rows: the switch did not turn back on (' + switchState(btn) + ')'); peek.owed = false; return true; }
        peek.clicked = now;
        console.log('[elm2] Matching rows: putting the switch back on (try ' + peek.tries + ', ' + switchState(btn) + ')');
        btn.click();
        return false;
    }
    // True once the pair's rows have been read (and the switch is back); false while that is still going on.
    // Each click is confirmed by the switch changing state (Element updates it a moment after the click) and repeated if it did not.
    function readMatchingRows() {
        const pk = getPairKey();
        // a switch turned off and not yet put back is dealt with first, whatever the page does to the pair key meanwhile
        if (peek.owed) {
            if (!restoreOwedSwitch()) return false;
            if (peek.phase === 'restoring' && peek.pair === pk) { peek.phase = 'done'; return true; }
            peek.pair = ''; peek.phase = 'start'; // an earlier pair's switch has been put back: start over for this one
        }
        if (peek.phase === 'restoring') { if (peek.pair === pk) { peek.phase = 'done'; return true; } peek.pair = ''; peek.phase = 'start'; }
        if (peek.phase === 'opening' && peek.pair !== pk) { // the pair changed while the rows were being opened: put the switch back first
            peek.owed = true; peek.tries = 0; peek.clicked = 0; peek.phase = 'start'; peek.pair = '';
            return false;
        }
        if (!pk) return true;
        if (peek.pair !== pk) { Object.assign(peek, { pair: pk, phase: 'start', wasHiding: false, since: 0, before: 0, clicked: 0, tries: 0, opened: 0 }); rowSnapshot = { pair: pk, rows: [] }; }
        const btn = hideMatchingBtn();
        if (!btn) {
            if (!peek.warned) { peek.warned = true; console.log('[elm2] No "Hide matching items" switch found: only the rows on screen are checked'); }
            return true;
        }
        const now = Date.now();
        const giveUp = (why) => { console.log('[elm2] Matching rows: ' + why + ' (' + switchState(btn) + ')'); peek.phase = 'done'; return true; };
        if (peek.phase === 'start') {
            if (!isHidingMatches(btn)) { peek.phase = 'done'; return true; } // already showing every row: nothing to open
            peek.wasHiding = true; peek.before = getDiffRows().length; peek.since = now; peek.clicked = now; peek.tries = 0; peek.phase = 'opening';
            console.log('[elm2] Matching rows: switch on, turning it off to read every row (' + switchState(btn) + ')');
            btn.click();
            return false;
        }
        if (peek.phase === 'opening') {
            if (isHidingMatches(btn)) { // the switch has not changed yet
                if (now - peek.clicked < 800) return false;
                if (++peek.tries > 3) return giveUp('the switch did not turn off');
                peek.clicked = now; btn.click();
                return false;
            }
            if (!peek.opened) peek.opened = now;
            if (getDiffRows().length <= peek.before && now - peek.opened < 1500) return false; // the rows have not shown up yet
            rowSnapshot = { pair: pk, rows: getDiffRows().map(rowRecord) };
            console.log('[elm2] Matching rows: read ' + rowSnapshot.rows.length + ' rows (' + (rowSnapshot.rows.length - peek.before) + ' were hidden)');
            peek.opened = 0; peek.phase = 'restoring'; peek.owed = true; peek.tries = 0; peek.clicked = 0;
            restoreOwedSwitch();
            return false;
        }
        // done: while the rows are showing (the switch was already off), keep the snapshot up to date
        if (!isHidingMatches(btn)) rowSnapshot = { pair: pk, rows: getDiffRows().map(rowRecord) };
        return true;
    }
    // ---- The cover: while a pair is being read (the matching rows shown, read and hidden again) and scored, the fields are covered by a
    // Material indeterminate progress, which also blocks clicks and keys on them. It never holds for more than BUSY_MAX_MS. ----
    function pairIsBusy() {
        const pk = isDedupReviewPage() && !completionCardVisible() ? getPairKey() : '';
        if (!pk) return false;
        let busy = peek.owed || peek.phase === 'opening' || peek.phase === 'restoring';
        if (!busy && peek.pair !== pk) { const btn = hideMatchingBtn(); busy = !!btn && isHidingMatches(btn); } // a new pair whose rows are still to be read
        if (!busy && Date.now() - pairFirstSeenAt < SCORE_WAIT_MS && pairFirstSeenAt && !currentRating()) busy = true; // Bolt's overview has not shown yet
        if (!busy) { busySince = 0; busyGaveUp = ''; return false; }
        if (busyGaveUp === pk) return false;
        if (!busySince) busySince = Date.now();
        if (Date.now() - busySince > BUSY_MAX_MS) { busyGaveUp = pk; busySince = 0; console.log('[elm2] The cover came off after ' + BUSY_MAX_MS / 1000 + ' s: the pair was still being read'); return false; }
        return true;
    }
    // The loading indicator's shapes, as polar curves (radius by angle) sampled into the same number of points, so the browser can morph
    // one into the next: soft burst, 9-sided cookie, pentagon, pill, sunny, 4-sided cookie, oval.
    const LI_POINTS = 64, LI_RADIUS = 20;
    const liPolygon = (k) => (t) => { const a = Math.PI / k, u = ((t % (2 * a)) + 2 * a) % (2 * a); const r = Math.cos(a) / Math.cos(u - a); return r + (1 - r) * 0.58; };
    const liSuper = (a, b, n) => (t) => Math.pow(Math.pow(Math.abs(Math.cos(t) / a), n) + Math.pow(Math.abs(Math.sin(t) / b), n), -1 / n);
    const LI_SHAPES = [(t) => 1 + 0.105 * Math.cos(10 * t), (t) => 1 + 0.075 * Math.cos(9 * t), liPolygon(5), liSuper(1, 0.7, 3.6), (t) => 1 + 0.14 * Math.cos(8 * t), (t) => 1 + 0.13 * Math.cos(4 * t), liSuper(1, 0.66, 2)];
    const liPath = (fn) => {
        const pts = [];
        for (let i = 0; i < LI_POINTS; i++) { const t = i / LI_POINTS * 2 * Math.PI; pts.push([Math.cos(t) * fn(t), Math.sin(t) * fn(t)]); }
        const m = Math.max.apply(null, pts.map(p => Math.hypot(p[0], p[1]))); // every shape fits the same circle
        return 'M' + pts.map(p => (p[0] / m * LI_RADIUS).toFixed(2) + ' ' + (p[1] / m * LI_RADIUS).toFixed(2)).join('L') + 'Z';
    };
    function loadingIndicator() {
        const NS = 'http://www.w3.org/2000/svg', ds = LI_SHAPES.map(liPath);
        const wrap = document.createElement('div'); wrap.className = 'elm2-li';
        const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-24 -24 48 48'); svg.setAttribute('aria-hidden', 'true');
        const g = document.createElementNS(NS, 'g'), path = document.createElementNS(NS, 'path');
        path.setAttribute('d', ds[0]);
        g.appendChild(path); svg.appendChild(g); wrap.appendChild(svg);
        if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return wrap; // a still shape
        // as in Material's own animation: each shape is held for 0.6 s and morphs into the next in 0.2 s (5.6 s for the seven), while the
        // whole shape keeps turning (two turns per round)
        const n = ds.length, dur = n * 0.8 + 's', HOLD = 0.6 / (n * 0.8), STEP = 0.8 / (n * 0.8);
        const values = [], keyTimes = [], splines = [];
        ds.forEach((d, i) => { values.push(d, d); keyTimes.push(i * STEP, i * STEP + HOLD); splines.push('0 0 1 1', '.4 0 .2 1'); });
        values.push(ds[0]); keyTimes.push(1); // 15 values, 14 segments: a hold and a morph for each shape
        const morph = document.createElementNS(NS, 'animate');
        morph.setAttribute('attributeName', 'd'); morph.setAttribute('dur', dur); morph.setAttribute('repeatCount', 'indefinite'); morph.setAttribute('calcMode', 'spline');
        morph.setAttribute('values', values.join(';'));
        morph.setAttribute('keyTimes', keyTimes.map(t => t.toFixed(4)).join(';'));
        morph.setAttribute('keySplines', splines.join(';'));
        path.appendChild(morph);
        const turn = document.createElementNS(NS, 'animateTransform');
        turn.setAttribute('attributeName', 'transform'); turn.setAttribute('type', 'rotate'); turn.setAttribute('from', '0'); turn.setAttribute('to', '720');
        turn.setAttribute('dur', dur); turn.setAttribute('repeatCount', 'indefinite');
        g.appendChild(turn);
        return wrap;
    }
    function updateBusyOverlay() {
        const form = getDiffForm(), host = form && (form.querySelector('form.diff-form') || form); // the form that holds the fields is the block the cover sits in
        let cover = document.getElementById('elm2-busy');
        busyNow = !!host && pairIsBusy();
        // Element's "Hide matching items" switch is hidden meanwhile too, so the script flipping it is not seen (it is still clicked)
        document.body.classList.toggle('elm2-reading', busyNow);
        if (!busyNow) { if (cover) cover.remove(); return; }
        if (cover && cover.parentElement === host) return;
        if (cover) cover.remove();
        if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
        cover = document.createElement('div');
        cover.id = 'elm2-busy'; cover.setAttribute('role', 'progressbar'); cover.setAttribute('aria-label', 'Reading the pair'); cover.setAttribute('aria-busy', 'true');
        cover.appendChild(loadingIndicator());
        host.appendChild(cover);
    }
    // keys do not reach the fields under the cover (Escape still cancels an auto-merge)
    document.addEventListener('keydown', (e) => {
        const cover = document.getElementById('elm2-busy');
        if (!cover || e.key === 'Escape' || !cover.parentElement || !cover.parentElement.contains(e.target)) return;
        e.preventDefault(); e.stopPropagation();
    }, true);
    function attemptAutoResolve() {
        if (peek.owed) restoreOwedSwitch(); // first, before any early return below
        updateBusyOverlay(); // the cover goes up before the switch is touched
        if (!isDedupReviewPage() || completionCardVisible()) { formWasAbsent = true; return; }
        if (!getContactNames().filter(Boolean).length) return; // page still loading
        if (formWasAbsent) {
            formWasAbsent = false;
            currentQueuePositionKey = '';
            mergedPairKey = '';
            skipInFlightKey = '';
        }
        resetStaleRows();
        snapshotNativeSelections(); // capture Bolt's defaults before anything below can click a row
        const pairKey = getPairKey();
        if (pairKey !== currentQueuePositionKey) {
            currentQueuePositionKey = pairKey;
            pairFirstSeenAt = Date.now();
            resolutionAttempted = false;
            engagementOpenedFor = '';
            previewPicks(null);
            cancelAutoMerge(); // (also stops a dismiss countdown)
            cancelAutoDismiss();
            delete document.body.dataset.csvDept;
            delete document.body.dataset.csvSpark1;
            delete document.body.dataset.csvSpark2;
            delete document.body.dataset.csvChoice;
            delete document.body.dataset.csvScore;
            delete document.body.dataset.csvPoints;
        }
        const readDone = readMatchingRows();
        updateBusyOverlay();
        if (!readDone) return; // the pair's rows are being read: decide nothing yet
        const blockers = getAllBlockers();
        applyBlockStyling(blockers);
        updateCsvSignal();
        // clearly different people (student IDs, birth dates) are dismissed, blocked or not
        if (!resolutionAttempted && dismissOn()) {
            const why = dismissReason();
            if (why === 'wait') return; // the birth dates are read from Bolt's overview, which has not shown yet
            if (why) { resolutionAttempted = true; startAutoDismiss(pairKey, why); return; }
        }
        if (blockers.length > 0) {
            if (resolutionAttempted) return;
            // which action applies depends on the rating, so a rating that has not shown yet is waited for (SCORE_WAIT_MS)
            if (ratingsDiffer() && !getScoreChipLevel() && Date.now() - pairFirstSeenAt < SCORE_WAIT_MS) return;
            resolutionAttempted = true;
            const act = blockedAction(pairAction(), CFG.ACTIONS);
            console.log('[elm2] Blocked:', blockers.map(b => b.type + (b.reason ? ' (' + b.reason + ')' : '')).join(', '),
                '| rating action', pairAction(), '->', act === 'skip' ? 'skip' : 'stop');
            if (act === 'skip') {
                setTimeout(() => skipToNext('blocked', blockerLabel(blockers)), 1200);
            } else announceStop('this pair is blocked (' + blockerLabel(blockers) + ').');
            return;
        }
        if (!resolutionAttempted) console.log('[elm2] Not blocked — allowed dept:', CFG.ALLOWED_DEPARTMENT, '| detected:', detectActualDepartment().dept);
        if (resolutionAttempted) return;
        // Wait for Element451 to apply its own default picks before we touch
        // anything, so we can record them first (give up after 3s in case Bolt
        // made no picks on this pair).
        const bolt = getDiffRows().filter(r => r.element.dataset.elm2AiSide).length;
        if (bolt === 0 && Date.now() - pairFirstSeenAt < 3000) return;
        // The rating decides which action applies (Stop, Merge, Skip or Dismiss). Bolt's score chip can render a moment after the field rows, so wait for it:
        // SCORE_WAIT_MS (4 s) to see it at all, and where the three ratings have different actions, up to 10 s (a slow load used to leave the pair
        // with the wrong action for good, because the pair is only judged once).
        const needsRating = ratingsDiffer();
        if (!getScoreChips().length && Date.now() - pairFirstSeenAt < (needsRating ? 10000 : SCORE_WAIT_MS)) return;
        if (needsRating && !getScoreChipLevel() && Date.now() - pairFirstSeenAt < 10000) return;
        // Dual personal emails: wait (up to 4s) for the engagement table, which the script opens itself.
        if (waitingForEngagement() && Date.now() - pairFirstSeenAt < 4000) return;
        resolutionAttempted = true;
        // Two-phase, mirroring the classic script: resolve now, then re-verify
        // shortly after in case more Workflow/Source rows loaded in the meantime.
        runAutoResolution();
        const phaseOnePairKey = pairKey;
        setTimeout(() => {
            if (getPairKey() !== phaseOnePairKey) return; // moved on already
            const laterBlockers = getAllBlockers();
            applyBlockStyling(laterBlockers);
            const laterWhy = dismissOn() ? dismissReason() : '';
            if (laterWhy && laterWhy !== 'wait') { startAutoDismiss(phaseOnePairKey, laterWhy); return; }
            if (laterBlockers.length > 0) {
                if (blockedAction(pairAction(), CFG.ACTIONS) === 'skip') { skipToNext('blocked', blockerLabel(laterBlockers)); }
                else announceStop('this pair is blocked (' + blockerLabel(laterBlockers) + ').');
                return;
            }
            runAutoResolution();
            const _rows = getDiffRows();
            console.log('[elm2] Resolution done —', _rows.length, 'fields,',
                _rows.filter(r => r.element.dataset.elm2ScriptSide).length, 'with our suggestion,',
                _rows.filter(r => r.element.dataset.elm2AiSide).length, 'with a Bolt default captured');
            const _byRule = {};
            _rows.forEach(r => { const rl = r.element.dataset.elm2Rule; if (r.element.dataset.elm2ScriptSide) _byRule[rl || '(unknown)'] = (_byRule[rl || '(unknown)'] || 0) + 1; });
            console.log('[elm2] Suggestions by rule:', JSON.stringify(_byRule));
            computeAutoApplyForPair();
            // Why a pick did / did not land: range inputs now, then each of our rows' state once the clicks have settled.
            console.log('[elm2] Rating action — high', CFG.ACTIONS.high, '| medium', CFG.ACTIONS.medium, '| low', CFG.ACTIONS.low, '| this pair:', pairAction(), '| score chip:', getScoreChipLevel() || '(not read)',
                '| chips on page:', document.querySelectorAll('elm-deduplication-score-chip').length + ' (' + Array.from(document.querySelectorAll('elm-deduplication-score-chip .bolt-chip')).map(c => chipLevel(c) || '?').join(',') + ')',
                '| picks applied:', pairInRange, '| use picks from:', CFG.USE_PICKS, '| applying:', autoApplyThisPair);
            setTimeout(() => {
                if (getPairKey() !== phaseOnePairKey) return;
                getDiffRows().filter(r => r.element.dataset.elm2ScriptSide).forEach(r => {
                    const landed = r.nativeSide === r.element.dataset.elm2ScriptSide;
                    console.log('[elm2] Pick check —', r.label, '| ours:', r.element.dataset.elm2ScriptSide, '| selected now:', r.nativeSide || '(none)',
                        '| rule:', r.element.dataset.elm2Rule, landed ? '| OK' : '| NOT APPLIED');
                });
            }, 1200);
            // The action chosen for this pair's rating. Stop leaves it for you (picks applied); Skip moves on (no popup); Dismiss counts down
            // to a dismissal; Merge starts the cancel window (the merge itself is clicked there, after a final safety re-check).
            const act = pairAction(), level = getScoreChipLevel(), name = level ? WRITE_LEVEL[level] : 'Rating';
            if (act === 'skip') { skipToNext('rated ' + (level || 'unknown') + ', set to Skip', level ? 'Rated ' + name : 'No rating'); return; }
            if (act === 'dismiss') { startAutoDismiss(phaseOnePairKey, level ? 'Rated ' + name : 'Rating', true); return; }
            if (act === 'merge') setTimeout(() => startAutoMerge(phaseOnePairKey), 500);
            else if (act === 'stop') announceStop(level ? 'this pair is rated ' + name + ', which is set to Stop.' : 'this pair has no rating yet and is set to Stop.');
        }, 600);
    }
    // Tracks merges regardless of who clicks "Merge Contacts" (always a
    // human, per above) so the counter/auto-navigate still work.
    let mergeButtonBound = null;
    let pendingMergeRecord = null; // { a, b, choice, at }: sent to the database once the merge is confirmed
    function sendMergedToDatabase() {
        const r = pendingMergeRecord;
        pendingMergeRecord = null;
        if (r && Date.now() - r.at < 20000) document.dispatchEvent(new CustomEvent('elm2-pair-merged', { detail: { a: r.a, b: r.b, choice: r.choice, lost: r.lost, names: r.names } }));
    }
    function bindMergeButtonTracking() {
        const btn = getSidebarActionButton('Merge Contacts');
        if (!btn || btn === mergeButtonBound) return;
        mergeButtonBound = btn;
        btn.addEventListener('click', () => {
            awaitingMergeResult = true;
            lastMergeContactNamesKey = getPairKey();
            // Worked out now (the rows are gone after the merge), shown when the Merge completed card appears.
            const st = mergeStats();
            pendingMergeToast = { text: 'Merge: ' + (st.applicant ? st.applicant : st.total > 0 ? st.agree + '/' + st.total : 'Bolt'), at: Date.now() };
            // For the database: which pair this was and what the script chose over Bolt, then record the
            // pair now (the poll might not have run yet).
            // the pair's rating is saved before it goes (a merged pair keeps its chip on the list)
            const unsaved = saveRatingNow();
            if (unsaved) console.log('[elm2] chips: merging without saving a rating (' + unsaved + '): this pair\'s chip on the list stays Pending');
            const sp = getSparkIds();
            // lost = the Spark ID that is merged away (the side not selected on the Spark Id row), '' if unknown
            const keep = keptSparkSide();
            pendingMergeRecord = { a: sp.a, b: sp.b, choice: choiceSummary("Bolt's picks"), lost: keep === 'left' ? sp.b : keep === 'right' ? sp.a : '', names: lostNameSides(), at: Date.now() };
            const rec = recordPairNow();
            if (rec.handled && !rec.recorded) console.log('[elm2] dept chip: merging without the pair in the database (' + (rec.reason || 'unknown') + '): its department chip on the list stays blank');
        });
    }
    // After a merge Element451 replaces the form with a "Merge completed" card
    // (bolt-card.merge-completion-state) holding "View merged contact" and "Next duplicate".
    // That card is the real merge-success signal: count the merge, then press "Next duplicate"
    // (not shown on the last pair, in which case nothing is clicked). Handled once per card.
    const completionCardVisible = () => Array.from(document.querySelectorAll('.merge-completion-state')).some(c => c.getClientRects().length);
    let skipToggleWarned = false;
    function syncSkipToggles() {
        document.body.classList.toggle('elm2-next-after-merge', CFG.NEXT_AFTER_MERGE);
        if (!CFG.NEXT_AFTER_MERGE || skipToggleWarned) return;
        const on = document.querySelector('bolt-slide-toggle.skip-merge-completion-toggle button[aria-checked="true"], bolt-slide-toggle.merge-completion-skip-toggle button[aria-checked="true"]');
        if (on) {
            skipToggleWarned = true;
            console.warn('[elm2] Element\'s "Skip merge completion screen" is ON: the Merge completed card never shows, so Next after merge cannot work. Turn that switch off (it stays visible while it is on).');
        }
    }
    function checkMergeCompletion() {
        const card = document.querySelector('.merge-completion-state');
        if (!card || card.dataset.elm2Handled || !card.getClientRects().length) return; // absent, handled, or hidden
        card.dataset.elm2Handled = '1';
        retractLateStop(); // a merge that was only slow: the stop notice sent for it is taken back
        formWasAbsent = true; // the next pair is a new one, whatever its key says
        if (pendingMergeToast && Date.now() - pendingMergeToast.at < 20000 && toastsEnabled()) showMergeNotice(pendingMergeToast.text, true);
        pendingMergeToast = null;
        sendMergedToDatabase();
        const qpm = getQueuePosition();
        console.log('[elm2] Merged' + (qpm ? ' ' + qpm.current + '/' + qpm.total : '')); // the card's sentence names the contacts, so it is not logged

        if (awaitingMergeResult) {
            awaitingMergeResult = false;
            if (CFG.SHOW_MERGE_COUNTER) incrementMergeCount();
        }
        if (!CFG.NEXT_AFTER_MERGE) return;
        setTimeout(() => {
            const btn = Array.from(card.querySelectorAll('.merge-completion-actions button'))
                .find(b => /^next duplicate$/i.test(b.textContent.trim()));
            if (!card.isConnected) return;
            if (btn && !btn.disabled) { console.log('[elm2] Next duplicate after merge'); btn.click(); }
            else { console.log('[elm2] No "Next duplicate" button after merge (last pair?)'); announceStop('that was the last pair (no "Next duplicate" button).'); }
        }, 900);
    }
    function checkForMergeResult() {
        checkMergeCompletion();
        if (!awaitingMergeResult) return;
        // Fallback for a merge without the completion card: success is "the pair on screen changed"
        // after Merge Contacts was clicked. It only fires once the app has already moved on, so it
        // never presses Next duplicate itself.
        const pairKey = getPairKey();
        if (pairKey && pairKey !== lastMergeContactNamesKey) {
            awaitingMergeResult = false;
            sendMergedToDatabase();
            if (CFG.SHOW_MERGE_COUNTER) incrementMergeCount();
            return;
        }
    }
    // Each step runs on its own: one that fails (Element451 changed a piece of markup, say) must not stop the steps
    // after it, tick after tick. A failure is logged once per step and message, not every 750 ms.
    const stepErrors = new Set();
    function runStep(fn) {
        try { fn(); }
        catch (e) {
            const key = (fn.name || 'step') + ': ' + (e && e.message || e);
            if (stepErrors.has(key) || stepErrors.size >= 50) return;
            stepErrors.add(key);
            console.error('[elm2] ' + (fn.name || 'a step') + ' failed (logged once; the other steps keep running):', e);
        }
    }
    const EVERY_PAGE_STEPS = [
        attemptAutoResolve, bindMergeButtonTracking, checkForMergeResult, injectMergeCounter, colorScoreChips, syncScoreChips,
        syncHeaderColor, // the header is on every page, not just the review page
        noteDedupPath,
        ensureManifest, // after the header colour is known (the icon uses it)
        injectPager, injectHistorySearch, stripFilterTooltips, syncSkipToggles
    ];
    const REVIEW_PAGE_STEPS = [syncBoltBlue, annotateRowColors, pinReviewQueueNav, annotateApplicantSide, injectPickComparisonBar, renderOurAnalysis, updateBusyOverlay];
    setInterval(() => {
        EVERY_PAGE_STEPS.forEach(runStep);
        if (isDedupReviewPage()) REVIEW_PAGE_STEPS.forEach(runStep);
    }, 750);
    // The page changes in bursts (hundreds of DOM changes while a pair renders): one check per burst, not one per change.
    let mergeCheckQueued = false;
    new MutationObserver(() => {
        if (mergeCheckQueued) return;
        mergeCheckQueued = true;
        setTimeout(() => { mergeCheckQueued = false; runStep(checkForMergeResult); }, 50);
    }).observe(document.body, { childList: true, subtree: true });
    // Score chips are labelled before the first paint of a new row (a frame, not the next 750 ms tick: until then a row showed Bolt's
    // own score for an instant) and again as soon as the Database script ties a row to its pair (data-csv-sparks).
    let chipFrame = 0;
    new MutationObserver(() => {
        if (chipFrame) return;
        chipFrame = requestAnimationFrame(() => { chipFrame = 0; runStep(syncScoreChips); });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-csv-sparks', 'data-csv-points'] });

    // =========================================================
    // MERGE COUNTER + SETTINGS PANE
    // (targets .bolt-navigation-right / elm-universal-search — confirmed
    // still present in the redesigned navbar)
    // =========================================================
    // "Merges 12" with the number in bold
    function setMergeCounterText(el, n) {
        const b = document.createElement('b');
        b.textContent = String(n);
        el.textContent = 'Merges ';
        el.appendChild(b);
    }
    function incrementMergeCount() {
        const count = parseInt(lsGet('elm_merge_count') || '0', 10) + 1;
        lsSet('elm_merge_count', String(count));
        const counterEl = document.getElementById('elm-merge-counter');
        if (counterEl) {
            setMergeCounterText(counterEl, count);
            counterEl.style.transform = 'scale(1.15)';
            setTimeout(() => { counterEl.style.transform = 'scale(1)'; }, 150);
        }
    }
    function injectMergeCounter() {
        const navRight = document.querySelector('.bolt-navigation-right');
        const searchBox = document.querySelector('elm-universal-search') || document.querySelector('.bolt-navigation-universal-search');
        if (!navRight || !searchBox || document.getElementById('elm-controls-wrapper')) return;
        const controlsWrapper = document.createElement('div');
        controlsWrapper.id = 'elm-controls-wrapper';

        const settingsBtn = document.createElement('button');
        settingsBtn.id = 'elm-settings-btn';
        // Inline SVG (Material "settings" outlined icon, 20px): a "⚙" text glyph renders as a colour emoji on macOS
        settingsBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46a.5.5 0 0 0-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65A.488.488 0 0 0 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1a.5.5 0 0 0-.61.22l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zm-1.98-1.71c.04.31.05.52.05.73s-.02.43-.05.73l-.14 1.13.89.7 1.08.84-.7 1.21-1.27-.51-1.04-.42-.9.68c-.43.32-.84.56-1.25.73l-1.06.43-.16 1.13-.2 1.35h-1.4l-.19-1.35-.16-1.13-1.06-.43c-.43-.18-.83-.41-1.23-.71l-.91-.7-1.06.43-1.27.51-.7-1.21 1.08-.84.89-.7-.14-1.13c-.03-.31-.05-.54-.05-.74s.02-.43.05-.73l.14-1.13-.89-.7-1.08-.84.7-1.21 1.27.51 1.04.42.9-.68c.43-.32.84-.56 1.25-.73l1.06-.43.16-1.13.2-1.35h1.39l.19 1.35.16 1.13 1.06.43c.43.18.83.41 1.23.71l.91.7 1.06-.43 1.27-.51.7 1.21-1.07.85-.89.7.14 1.13zM12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>';
        settingsBtn.title = 'Settings';
        settingsBtn.onclick = (e) => { e.stopPropagation(); toggleSettingsPane(); };
        controlsWrapper.appendChild(settingsBtn);

        if (CFG.SHOW_MERGE_COUNTER) {
            const counterWrapper = document.createElement('div');
            counterWrapper.id = 'elm-counter-wrapper';
            const counterEl = document.createElement('span');
            counterEl.id = 'elm-merge-counter';
            setMergeCounterText(counterEl, lsGet('elm_merge_count') || '0');
            counterEl.style.transition = 'transform 0.15s ease-out';
            const resetBtn = document.createElement('button');
            resetBtn.id = 'elm-reset-btn';
            resetBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z"/></svg>';
            resetBtn.setAttribute('aria-label', 'Reset merge counter');
            resetBtn.title = 'Reset merge counter';
            resetBtn.onclick = (e) => {
                e.stopPropagation();
                if (confirm('Reset merge counter to 0?')) {
                    lsSet('elm_merge_count', '0');
                    setMergeCounterText(counterEl, 0);
                }
            };
            counterWrapper.appendChild(counterEl);
            counterWrapper.appendChild(resetBtn);
            controlsWrapper.appendChild(counterWrapper);
        }
        navRight.insertBefore(controlsWrapper, searchBox.parentElement && searchBox.parentElement !== navRight ? searchBox.parentElement : searchBox);
    }
    function toggleSettingsPane(forceState) {
        let overlay = document.getElementById('elm-settings-overlay');
        let pane = document.getElementById('elm-settings-pane');
        if (!pane) { injectSettingsPane(); overlay = document.getElementById('elm-settings-overlay'); pane = document.getElementById('elm-settings-pane'); }
        const shouldOpen = forceState !== undefined ? forceState : !pane.classList.contains('open');
        // The pane is created on the first click. Without a reflow in between, the browser sees it
        // already open and skips the slide-in.
        void pane.offsetWidth;
        pane.classList.toggle('open', shouldOpen);
        overlay.classList.toggle('open', shouldOpen);
        followBackdrops(); // the title bar dims with the overlay
    }
    function injectSettingsPane() {
        if (document.getElementById('elm-settings-pane')) return;
        const overlay = document.createElement('div');
        overlay.id = 'elm-settings-overlay';
        overlay.onclick = () => toggleSettingsPane(false);
        document.body.appendChild(overlay);

        const pane = document.createElement('div');
        pane.id = 'elm-settings-pane';
        const actionOptions = ACTION_NAMES.map(a => `<option value="${a}">${a.charAt(0).toUpperCase() + a.slice(1)}</option>`).join('');
        pane.innerHTML = `
            <div class="settings-header">
                <button id="elm-settings-close" aria-label="Close settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button>
                <div class="settings-title">Settings</div>
            </div>
            <div class="settings-body">
                <div id="elm-install-card" class="elm-install" hidden>
                    <button id="elm-install-x" class="elm-install-x" aria-label="Dismiss"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button>
                    <div class="elm-install-title">Install as an app</div>
                    <p>Open Element451 in its own window, without the browser's tabs and address bar.</p>
                    <button id="elm-install-btn" class="elm-install-btn">Install</button>
                </div>
                <div class="settings-section-title">Automation</div>
                <div class="elm-list">
                <div class="elm-item">
                <div class="setting-row elm-seg-head"><label>What to do, by rating</label></div>
                <div class="setting-row elm-action-row"><label for="elm-action-high">High</label><select id="elm-action-high" class="elm-action" data-rating="high">${actionOptions}</select></div>
                <div class="setting-row elm-action-row"><label for="elm-action-medium">Medium</label><select id="elm-action-medium" class="elm-action" data-rating="medium">${actionOptions}</select></div>
                <div class="setting-row elm-action-row"><label for="elm-action-low">Low</label><select id="elm-action-low" class="elm-action" data-rating="low">${actionOptions}</select></div>
                <div id="elm-actions-desc" class="elm-level-desc elm-desc-2"></div>
                </div>
                <div class="elm-item">
                <div class="setting-row elm-seg-head"><label>Allowed departments</label></div>
                <div class="elm-checks">
                    <label class="elm-check"><input type="checkbox" id="elm-dept-undergrad"><span class="elm-check-box"></span><span>UnderGrad</span></label>
                    <label class="elm-check"><input type="checkbox" id="elm-dept-gradia"><span class="elm-check-box"></span><span>Grad/IA</span></label>
                    <label class="elm-check"><input type="checkbox" id="elm-allow-appeal"><span class="elm-check-box"></span><span>Appeal</span></label>
                    <label class="elm-check"><input type="checkbox" id="elm-allow-forbidden"><span class="elm-check-box"></span><span>Forbidden</span></label>
                </div>
                <div id="elm-dept-desc" class="elm-level-desc"></div>
                <div id="elm-allow-desc" class="elm-level-desc"></div>
                </div>
                <div class="elm-item">
                <div class="setting-row elm-seg-head"><label>Use picks from</label></div>
                <div class="elm-seg" id="elm-use-picks" role="radiogroup" aria-label="Use picks from">
                    <button type="button" role="radio" data-v="bolt">Bolt's</button>
                    <button type="button" role="radio" data-v="ours">Ours</button>
                </div>
                <div id="elm-use-picks-desc" class="elm-level-desc elm-desc-2"></div>
                </div>
                <div class="elm-item">
                <div class="setting-row" id="elm-countdown-row">
                    <label for="elm-merge-countdown">Countdown</label>
                    <select id="elm-merge-countdown">
                        <option value="2">2 seconds</option><option value="3">3 seconds</option><option value="4">4 seconds</option><option value="race">4 seconds, race lights</option>
                        <option value="5">5 seconds</option><option value="6">6 seconds</option><option value="8">8 seconds</option>
                        <option value="10">10 seconds</option><option value="15">15 seconds</option>
                    </select>
                </div>
                </div>
                <div class="elm-item">
                <div class="setting-row"><label>Dismiss different Coyote IDs and birth dates</label>${toggleHtml('elm-dismiss-id-mismatch')}</div>
                <div class="elm-level-desc">Dismisses a pair with different Coyote IDs or clearly different birth dates, whatever its rating. A countdown comes first.</div>
                </div>
                <div class="elm-item">
                <div class="setting-row"><label>Notify when auto-merge stops</label>${toggleHtml('elm-notify-stop')}</div>
                <div class="elm-level-desc">A system notification when a pair needs you.</div>
                </div>
                <div class="elm-item">
                <div class="setting-row"><label>Next after merge</label>${toggleHtml('elm-next-after-merge')}</div>
                <div class="elm-level-desc elm-next-desc">After a merge, goes to the next pair. Hides Element\'s own "Skip merge completion screen" switches.</div>
                </div>
                </div>
                <div class="settings-section-title">Display</div>
                <div class="elm-list">
                <div class="elm-item">
                <div class="setting-row"><label>Highlight Rows</label>${toggleHtml('elm-highlight-rows')}</div>
                </div>
                <div class="elm-item">
                <div class="setting-row"><label>Toasts</label>${toggleHtml('elm-outcome-toasts')}</div>
                <div class="elm-level-desc elm-toast-desc">Short messages like "Merge: 2/3" or "Skip: Appeal". Always on when a rating is Merge, Skip or Dismiss; off when every rating is Skip.</div>
                </div>
                </div>
                <div id="elm-settings-info">
                    <div class="settings-section-title">Info</div>
                    <div class="elm-list"><div class="elm-item"><div class="settings-build">Main script · v${VERSION}</div>${window.__elm451Extension ? '<div class="settings-build" id="elm-settings-ext-build">Extension · v' + String(window.__elm451Extension).replace(/[^0-9.]/g, '') + '</div>' : ''}</div></div>
                </div>
            </div>
        `;
        document.body.appendChild(pane);
        document.getElementById('elm-settings-close').onclick = () => toggleSettingsPane(false);
        document.getElementById('elm-install-btn').onclick = async () => {
            const prompt = installPrompt;
            if (!prompt) return;
            installPrompt = null; // Chrome allows one prompt() per event
            syncInstallCard();
            try { await prompt.prompt(); } catch (e) { /* the dialog could not open; Chrome offers a new event later */ }
        };
        document.getElementById('elm-install-x').onclick = () => { lsSet('elm_install_dismissed', 'true'); syncInstallCard(); };
        syncInstallCard();
        function toggleHtml(id) {
            return `<label class="elm-toggle-switch"><input type="checkbox" id="${id}"><span class="elm-toggle-slider"></span></label>`;
        }
        // One drop-down per rating: Stop, Merge, Skip or Dismiss (see RATING ACTIONS)
        const actionSelects = Array.from(document.querySelectorAll('#elm-settings-pane select.elm-action'));
        const actionsDesc = document.getElementById('elm-actions-desc');
        const ACTION_DESC = {
            stop: 'Stop: apply our picks, then leave it to you.',
            merge: 'Merge: apply our picks, then merge after a countdown.',
            skip: 'Skip: go to the next pair.',
            dismiss: 'Dismiss: dismiss after a countdown.'
        };
        const syncActions = () => {
            const a = CFG.ACTIONS;
            actionSelects.forEach(sel => { sel.value = a[sel.dataset.rating]; });
            const used = ACTION_NAMES.filter(n => RATING_LEVELS.some(r => a[r] === n));
            // one line per action in use, then the notes on their own lines
            actionsDesc.textContent = used.map(n => ACTION_DESC[n]).join('\n') + '\nBlocked pairs are skipped.';
        };
        actionSelects.forEach(sel => sel.addEventListener('change', () => {
            lsSet(ACTION_KEY(sel.dataset.rating), sel.value);
            syncActions();
            if (sel.value === 'merge' && CFG.NOTIFY_STOP) askNotifyPermission(); // the choice is a click: the browser can ask now
            // a countdown that is running for a pair whose action is no longer Merge / Dismiss is stopped
            const now = pairAction();
            if (mergeTimer && !dismissState && now !== 'merge') cancelAutoMerge('Auto-merge cancelled');
            if (dismissState && dismissState.rated && now !== 'dismiss') cancelAutoMerge('Auto-dismiss cancelled');
            syncCountdown(); syncToasts();
            reapplyForLevel();
        }));
        function setupSegmented(id, get, set, describe, onChange) {
            const el = document.getElementById(id);
            const desc = document.getElementById(id + '-desc');
            const sync = () => {
                el.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === get())));
                desc.textContent = describe(get());
            };
            sync();
            el.addEventListener('click', (e) => {
                const b = e.target.closest('button');
                if (!b) return;
                set(b.dataset.v);
                sync();
                if (onChange) onChange();
            });
        }
        setupSegmented('elm-use-picks', () => CFG.USE_PICKS, v => lsSet('elm_use_picks', v),
            v => v === 'ours' ? 'Our rules choose the side, including the applicant rule.' : "Bolt's picks stay; ours only fill blank rows.",
            reapplyForLevel);
        const countdownSelect = document.getElementById('elm-merge-countdown');
        const countdownRow = document.getElementById('elm-countdown-row');
        // the countdown is for a merge or a dismissal: dimmed when no rating is on Merge or Dismiss and the Coyote ID / birth date dismissal is off
        function syncCountdown() {
            const active = RATING_LEVELS.some(r => CFG.ACTIONS[r] === 'merge' || CFG.ACTIONS[r] === 'dismiss') || CFG.DISMISS_ID_MISMATCH;
            countdownSelect.disabled = !active;
            countdownRow.style.opacity = active ? '' : '.38';
        }
        countdownSelect.value = CFG.COUNTDOWN_STYLE === 'race' ? 'race' : String(CFG.MERGE_COUNTDOWN);
        countdownSelect.addEventListener('change', () => lsSet('elm_merge_countdown', countdownSelect.value));
        // Toasts: the switch is forced off (every rating on Skip: a scan) or on (any rating on Merge, Skip or Dismiss) and greyed out.
        const toastsEl = document.getElementById('elm-outcome-toasts');
        function syncToasts() {
            const off = toastsForcedOff(), on = toastsForcedOn();
            toastsEl.checked = !off && (on || getBoolSetting('elm_outcome_toasts', true));
            toastsEl.disabled = off || on;
            toastsEl.closest('.setting-row').style.opacity = (off || on) ? '.38' : '';
        }
        toastsEl.addEventListener('change', () => lsSet('elm_outcome_toasts', String(toastsEl.checked)));
        syncActions(); syncCountdown(); syncToasts();
        setupToggle('elm-dismiss-id-mismatch', 'elm_dismiss_id_mismatch', () => { syncCountdown(); syncToasts(); });
        setupToggle('elm-notify-stop', 'elm_notify_stop', () => { if (CFG.NOTIFY_STOP) askNotifyPermission(); });
        setupToggle('elm-next-after-merge', 'elm_next_after_merge');
        setupToggle('elm-highlight-rows', 'elm_highlight_rows');
        function setupToggle(elementId, storageKey, onChange, defaultValue = true) {
            const el = document.getElementById(elementId);
            if (!el) return;
            el.checked = getBoolSetting(storageKey, defaultValue);
            el.addEventListener('change', () => {
                lsSet(storageKey, String(el.checked));
                if (onChange) onChange();
            });
        }
        // Allowed departments: two checkboxes, stored in the same key and values as the old drop-down (All, UnderGrad, Grad/IA, None)
        const deptUnder = document.getElementById('elm-dept-undergrad'), deptGrad = document.getElementById('elm-dept-gradia'), deptDesc = document.getElementById('elm-dept-desc');
        function showDeptDesc() {
            deptDesc.textContent = deptUnder.checked && deptGrad.checked ? 'Both departments are worked on.'
                : deptUnder.checked ? 'Only UnderGrad pairs; others are blocked.'
                : deptGrad.checked ? 'Only Grad/IA pairs; others are blocked.'
                : 'No department allowed: every pair is blocked.';
        }
        const deptNow = CFG.ALLOWED_DEPARTMENT;
        deptUnder.checked = deptNow === 'All' || deptNow === 'UnderGrad';
        deptGrad.checked = deptNow === 'All' || deptNow === 'Grad/IA';
        showDeptDesc();
        [deptUnder, deptGrad].forEach(box => box.addEventListener('change', () => {
            lsSet('elm_allowed_department', deptUnder.checked && deptGrad.checked ? 'All' : deptUnder.checked ? 'UnderGrad' : deptGrad.checked ? 'Grad/IA' : 'None');
            showDeptDesc();
        }));
        // Appeal and Forbidden sit with the departments: ticked means those pairs are worked on instead of blocked (both start unticked)
        const allowAppeal = document.getElementById('elm-allow-appeal'), allowForbidden = document.getElementById('elm-allow-forbidden'), allowDesc = document.getElementById('elm-allow-desc');
        function showAllowDesc() {
            const a = allowAppeal.checked, f = allowForbidden.checked;
            allowDesc.textContent = a && f ? 'Appeal and Forbidden pairs are worked on, not blocked.'
                : a ? 'Appeal pairs are worked on. Forbidden stay blocked.'
                : f ? 'Forbidden pairs are worked on. Appeal stay blocked.'
                : 'Appeal and Forbidden pairs stay blocked.';
        }
        allowAppeal.checked = CFG.ALLOW_APPEAL; allowForbidden.checked = CFG.ALLOW_FORBIDDEN;
        showAllowDesc();
        [[allowAppeal, 'elm_allow_appeal'], [allowForbidden, 'elm_allow_forbidden']].forEach(([box, key]) => box.addEventListener('change', () => {
            lsSet(key, box.checked ? 'true' : 'false');
            showAllowDesc();
        }));
    }

})();
