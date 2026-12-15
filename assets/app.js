/* TV home screen: the installed Home app (tizen/config.xml) or a TizenBrew "app" module.
   Runs on Tizen 5.0 (Chromium 63): no optional chaining, no ??, no catch without a binding,
   no Promise.finally. */
(function () {
  'use strict';
  if (window.HOME_STARTED) return; // the loader may fall back to the built-in copy while GitHub's arrives
  window.HOME_STARTED = true;

  var VERSION = '1.8.0';
  var T0 = (window.performance && performance.timing && performance.timing.navigationStart) || Date.now();
  var params = new URLSearchParams(location.search);
  var DEMO = params.has('demo');
  var CINEMETA = 'https://v3-cinemeta.strem.io';
  var IMG = function (kind, id) { return 'https://images.metahub.space/' + kind + '/medium/' + id + '/img'; };
  // cards are 400x225: the 480px still is ~22 KB, the full-screen one ~560 KB and 8 MB once decoded
  var THUMB = function (id) { return 'https://images.metahub.space/background/small/' + id + '/img'; };
  // Installed Samsung apps with these names come first in the default Apps row.
  var FAVOURITE_APPS = ['Netflix', 'YouTube', 'Prime Video', 'Disney+', 'HBO Max', 'Max', 'SkyShowtime', 'Spotify', 'Apple TV'];
  var DEFAULT_PINNED = 10;
  // Idle-screen photos from Wikimedia Commons featured pictures: [1920px image, place, photographer].
  var PHOTOS_JAPAN = [
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Colorful_neon_street_signs_in_Kabukich%C5%8D%2C_Shinjuku%2C_Tokyo.jpg/1920px-Colorful_neon_street_signs_in_Kabukich%C5%8D%2C_Shinjuku%2C_Tokyo.jpg", "Kabukichō, Shinjuku, Tokyo", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f3/Illuminated_facade_of_a_restaurant_serving_traditional_food_with_fresh_vegetables_in_Chiyoda%2C_Tokyo.jpg/1920px-Illuminated_facade_of_a_restaurant_serving_traditional_food_with_fresh_vegetables_in_Chiyoda%2C_Tokyo.jpg", "Restaurant front, Tokyo", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Illuminated_street_corner_at_blue_hour_-_facade_of_the_building_Fujiya_in_Ginza_Chuo-ku_Tokyo_Japan.jpg/1920px-Illuminated_street_corner_at_blue_hour_-_facade_of_the_building_Fujiya_in_Ginza_Chuo-ku_Tokyo_Japan.jpg", "Street corner at blue hour, Tokyo", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Shinjuku_Gyoen_National_Garden_and_NTT_DoCoMo_Yoyogi_Building%2C_Tokyo%2C_Japan.jpg/1920px-Shinjuku_Gyoen_National_Garden_and_NTT_DoCoMo_Yoyogi_Building%2C_Tokyo%2C_Japan.jpg", "Shinjuku Gyoen, Tokyo", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Tokyo_Metro_and_JR_East_at_Ochanomizu%2C_Tokyo.jpg/1920px-Tokyo_Metro_and_JR_East_at_Ochanomizu%2C_Tokyo.jpg", "Ochanomizu, Tokyo", "David Gubler"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9d/Wooden_footbridge_in_Shinjuku_Gyoen_National_Garden%2C_Tokyo%2C_Japan%2C_a_sunny_day_with_blue_sky.jpg/1920px-Wooden_footbridge_in_Shinjuku_Gyoen_National_Garden%2C_Tokyo%2C_Japan%2C_a_sunny_day_with_blue_sky.jpg", "Shinjuku Gyoen, Tokyo", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/X-shaped_pedestrian_Sakura_bridge_over_Sumida_river%2C_linking_Tait%C5%8D_and_Sumida_wards%2C_view_from_Tokyo_Skytree%2C_Japan.jpg/1920px-X-shaped_pedestrian_Sakura_bridge_over_Sumida_river%2C_linking_Tait%C5%8D_and_Sumida_wards%2C_view_from_Tokyo_Skytree%2C_Japan.jpg", "Sakura Bridge over the Sumida, Tokyo", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Bamboo_Forest%2C_Arashiyama%2C_Kyoto%2C_Japan.jpg/1920px-Bamboo_Forest%2C_Arashiyama%2C_Kyoto%2C_Japan.jpg", "Bamboo forest, Arashiyama, Kyoto", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Dry-sand_Zen_garden_made_of_beige_stripes_a_sunny_day_at_Higashiyama_Jisho-ji_Buddhist_temple_Ginkaku-ji_Kyoto_Japan.jpg/1920px-Dry-sand_Zen_garden_made_of_beige_stripes_a_sunny_day_at_Higashiyama_Jisho-ji_Buddhist_temple_Ginkaku-ji_Kyoto_Japan.jpg", "Zen garden, Kyoto", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Founder%27s_Hall_gate_of_Higashi-Honganji_Temple%2C_with_water_reflection%2C_Kyoto%2C_Japan.jpg/1920px-Founder%27s_Hall_gate_of_Higashi-Honganji_Temple%2C_with_water_reflection%2C_Kyoto%2C_Japan.jpg", "Higashi-Honganji, Kyoto", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Kimono_Forest_at_night%2C_Arashiyama_Station%2C_Arashiyama%2C_Kyoto%2C_Japan.jpg/1920px-Kimono_Forest_at_night%2C_Arashiyama_Station%2C_Arashiyama%2C_Kyoto%2C_Japan.jpg", "Kimono Forest, Arashiyama, Kyoto", "Yasumichi Morita Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/Ninna-ji%27s_Golden_Hall%2C_front_view_of_the_Shingon_Buddhist_temple%2C_Uky%C5%8D-ku%2C_Kyoto%2C_Japan.jpg/1920px-Ninna-ji%27s_Golden_Hall%2C_front_view_of_the_Shingon_Buddhist_temple%2C_Uky%C5%8D-ku%2C_Kyoto%2C_Japan.jpg", "Ninna-ji, Kyoto", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Pedestrian_road_with_pavements_and_paper_umbrellas%2C_Higashiyama-ku%2C_Kyoto%2C_Japan%2C_early_morning.jpg/1920px-Pedestrian_road_with_pavements_and_paper_umbrellas%2C_Higashiyama-ku%2C_Kyoto%2C_Japan%2C_early_morning.jpg", "Old street, Kyoto", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/9/99/Sunlight_through_clouds_and_view_of_Ginkaku-ji_Temple_from_above%2C_Kyoto%2C_Japan.jpg/1920px-Sunlight_through_clouds_and_view_of_Ginkaku-ji_Temple_from_above%2C_Kyoto%2C_Japan.jpg", "Ginkaku-ji, Kyoto", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Togetsu-kyo_bridge_at_dusk%2C_Kyoto%2C_Japan.jpg/1920px-Togetsu-kyo_bridge_at_dusk%2C_Kyoto%2C_Japan.jpg", "Togetsu-kyō Bridge at dusk, Kyoto", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/Togetsu-ky%C5%8D_bridge_at_golden_hour%2C_Kyoto%2C_Japan.jpg/1920px-Togetsu-ky%C5%8D_bridge_at_golden_hour%2C_Kyoto%2C_Japan.jpg", "Togetsu-kyō Bridge at golden hour, Kyoto", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Water_reflection_of_Kinkaku-ji_Temple_a_sunny_day%2C_Kyoto%2C_Japan.jpg/1920px-Water_reflection_of_Kinkaku-ji_Temple_a_sunny_day%2C_Kyoto%2C_Japan.jpg", "Kinkaku-ji, Kyoto", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Wooden_and_bamboo_facades_of_dwellings_with_sudare_in_a_cobbled_street_of_Gion%2C_perspective_effect_with_vanishing_point%2C_Kyoto%2C_Japan.jpg/1920px-Wooden_and_bamboo_facades_of_dwellings_with_sudare_in_a_cobbled_street_of_Gion%2C_perspective_effect_with_vanishing_point%2C_Kyoto%2C_Japan.jpg", "Old wooden houses, Kyoto", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Yasaka-dori_early_morning_with_street_lanterns_and_the_Tower_of_Yasaka_%28Hokan-ji_Temple%29%2C_Kyoto%2C_Japan.jpg/1920px-Yasaka-dori_early_morning_with_street_lanterns_and_the_Tower_of_Yasaka_%28Hokan-ji_Temple%29%2C_Kyoto%2C_Japan.jpg", "Yasaka-dōri, Kyoto", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Japanese_garden_at_Daisen_Park_in_Sakai%2C_October_2018_-_662.jpg/1920px-Japanese_garden_at_Daisen_Park_in_Sakai%2C_October_2018_-_662.jpg", "Japanese garden, Daisen Park, Sakai", "Laitche"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/4/48/Japanese_garden_scenery_at_Expo%E2%80%9970_Commemorative_Park_in_Osaka%2C_November_2017_-_146.jpg/1920px-Japanese_garden_scenery_at_Expo%E2%80%9970_Commemorative_Park_in_Osaka%2C_November_2017_-_146.jpg", "Japanese garden, Expo '70 Park, Osaka", "Laitche"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Osaka_Castle_Outer_Moat_and_Osaka_Business_Park%2C_November_2016.jpg/1920px-Osaka_Castle_Outer_Moat_and_Osaka_Business_Park%2C_November_2016.jpg", "Osaka Castle moat", "Martin Falbisoner"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Umeda_Sky_Building%2C_Osaka%2C_November_2016_-01.jpg/1920px-Umeda_Sky_Building%2C_Osaka%2C_November_2016_-01.jpg", "Umeda Sky Building, Osaka", "Martin Falbisoner"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/205kei_train_in_JR_Nikko_line_02.JPG/1920px-205kei_train_in_JR_Nikko_line_02.JPG", "JR Nikkō Line, Tochigi", "Fortew F"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Himeji_Castle%2C_November_2016_-02.jpg/1920px-Himeji_Castle%2C_November_2016_-02.jpg", "Himeji Castle", "Martin Falbisoner"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Imagoura_Kasumi_Coast04bs4440.jpg/1920px-Imagoura_Kasumi_Coast04bs4440.jpg", "Kasumi coast, Hyōgo", "663highland"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/8/83/Kiyomizu-dera%2C_Kyoto%2C_November_2016_-01.jpg/1920px-Kiyomizu-dera%2C_Kyoto%2C_November_2016_-01.jpg", "Kiyomizu-dera, Kyoto", "Martin Falbisoner"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Mount_Fuji_at_sunset%2C_March_2025.jpg/1920px-Mount_Fuji_at_sunset%2C_March_2025.jpg", "Mount Fuji at sunset", "Romain Guy"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Nagoya_Castle%28Larger%29.jpg/1920px-Nagoya_Castle%28Larger%29.jpg", "Nagoya Castle", "Base64"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/Naha_Okinawa_Japan_Shuri-Castle-02.jpg/1920px-Naha_Okinawa_Japan_Shuri-Castle-02.jpg", "Shuri Castle, Okinawa", "CEphoto"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Night_view_of_Rokk%C5%8D_Island_and_Higashinada-ku%2C_Kobe%2C_Japan.jpg/1920px-Night_view_of_Rokk%C5%8D_Island_and_Higashinada-ku%2C_Kobe%2C_Japan.jpg", "Kobe at night", "Laitr Keiows"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/Ninomaru_Palace%2C_November_2016.jpg/1920px-Ninomaru_Palace%2C_November_2016.jpg", "Ninomaru Palace, Kyoto", "Martin Falbisoner"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Shirakawago.jpg/1920px-Shirakawago.jpg", "Shirakawa-gō", "Jordy Meow"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/View_towards_Mount_Fuji_from_Arakurayama_Sengen_Park_in_Fujiyoshida%2C_Yamanashi%2C_Japan%2C_2024_May_-_2.jpg/1920px-View_towards_Mount_Fuji_from_Arakurayama_Sengen_Park_in_Fujiyoshida%2C_Yamanashi%2C_Japan%2C_2024_May_-_2.jpg", "Mount Fuji from Arakurayama Sengen Park", "Ximonic"]
  ];
  var PHOTOS_CITIES = [
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Canary_Wharf_from_Limehouse_London_June_2016_HDR.jpg/1920px-Canary_Wharf_from_Limehouse_London_June_2016_HDR.jpg", "Canary Wharf, London", "King of Hearts"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/Frankfurt_Skyline_2022_bei_Nacht.jpg/1920px-Frankfurt_Skyline_2022_bei_Nacht.jpg", "Frankfurt at night", "Jörg Braukmann"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/Lower_Manhattan_from_Jersey_City_November_2016_002.jpg/1920px-Lower_Manhattan_from_Jersey_City_November_2016_002.jpg", "Lower Manhattan from Jersey City", "King of Hearts"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Lower_Manhattan_from_Jersey_City_September_2020_panorama.jpg/1920px-Lower_Manhattan_from_Jersey_City_September_2020_panorama.jpg", "Lower Manhattan from Jersey City", "King of Hearts"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Perth_%28AU%29%2C_Elizabeth_Quay_Bridge_--_2019_--_0346-8_%28crop_2%29.jpg/1920px-Perth_%28AU%29%2C_Elizabeth_Quay_Bridge_--_2019_--_0346-8_%28crop_2%29.jpg", "Elizabeth Quay Bridge, Perth", "Dietmar Rabich"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/3/32/Pudong_Shanghai_November_2017_HDR_panorama.jpg/1920px-Pudong_Shanghai_November_2017_HDR_panorama.jpg", "Pudong at night, Shanghai", "King of Hearts"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/d/df/Pudong_Shanghai_November_2017_panorama.jpg/1920px-Pudong_Shanghai_November_2017_panorama.jpg", "Pudong, Shanghai", "King of Hearts"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Seattle_from_Space_Needle_June_2018_010.jpg/1920px-Seattle_from_Space_Needle_June_2018_010.jpg", "Seattle from the Space Needle", "King of Hearts"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Skyline_de_Chicago_desde_el_centro%2C_Illinois%2C_Estados_Unidos%2C_2012-10-20%2C_DD_06.jpg/1920px-Skyline_de_Chicago_desde_el_centro%2C_Illinois%2C_Estados_Unidos%2C_2012-10-20%2C_DD_06.jpg", "Chicago", "Diego Delso"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/Skyline_of_the_Central_Business_District_of_Singapore_with_Esplanade_Bridge_in_the_evening.jpg/1920px-Skyline_of_the_Central_Business_District_of_Singapore_with_Esplanade_Bridge_in_the_evening.jpg", "Marina Bay, Singapore", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Skyline_of_the_Central_Business_District_of_Singapore_with_Esplanade_Bridge.jpg/1920px-Skyline_of_the_Central_Business_District_of_Singapore_with_Esplanade_Bridge.jpg", "Marina Bay at night, Singapore", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/2/27/Skylines_of_the_Central_Business_District%2C_Singapore_at_dusk.jpg/1920px-Skylines_of_the_Central_Business_District%2C_Singapore_at_dusk.jpg", "Marina Bay, Singapore", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/1/12/Toronto_-_ON_-_Skyline10.jpg/1920px-Toronto_-_ON_-_Skyline10.jpg", "Toronto", "Taxiarchos228"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Vista_de_Seattle%2C_Washington%2C_Estados_Unidos%2C_2017-09-02%2C_DD_07-08_HDR.jpg/1920px-Vista_de_Seattle%2C_Washington%2C_Estados_Unidos%2C_2017-09-02%2C_DD_07-08_HDR.jpg", "Seattle at night", "Diego Delso"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/13-08-09-peak-by-RalfR-04.jpg/1920px-13-08-09-peak-by-RalfR-04.jpg", "Hong Kong from Victoria Peak", "Ralf Roletschek"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/Duck_ling_ship_hong_kong.jpg/1920px-Duck_ling_ship_hong_kong.jpg", "Junk on Victoria Harbour, Hong Kong", "Arne Müseler"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/International_Commerce_Centre_on_Victoria_Harbour.jpg/1920px-International_Commerce_Centre_on_Victoria_Harbour.jpg", "Victoria Harbour, Hong Kong", "Wilfredo Rodríguez"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5e/Vista_del_Puerto_de_Victoria_desde_Sky100%2C_Hong_Kong%2C_2013-08-09%2C_DD_10.JPG/1920px-Vista_del_Puerto_de_Victoria_desde_Sky100%2C_Hong_Kong%2C_2013-08-09%2C_DD_10.JPG", "Victoria Harbour from Sky100, Hong Kong", "Diego Delso"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ad/Wan_Chai.jpg/1920px-Wan_Chai.jpg", "Wan Chai, Hong Kong", "Base64"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/1_singapore_national_day_parade_2011_fireworks.jpg/1920px-1_singapore_national_day_parade_2011_fireworks.jpg", "Fireworks over Marina Bay, Singapore", "chensiyuan"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Aerial_photographs_of_The_Fullerton_Hotel_of_Singapore_at_night.jpg/1920px-Aerial_photographs_of_The_Fullerton_Hotel_of_Singapore_at_night.jpg", "The Fullerton Hotel, Singapore", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f3/ArtScience_Museum%2C_Marina_Bay_Sands%2C_Singapore.jpg/1920px-ArtScience_Museum%2C_Marina_Bay_Sands%2C_Singapore.jpg", "ArtScience Museum, Singapore", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/At_Jewel_Changi%2C_Singapore_2023_36.jpg/1920px-At_Jewel_Changi%2C_Singapore_2023_36.jpg", "Jewel Changi, Singapore", "Mike Peel"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Boat_passing_under_Elgin_Bridge_during_blue_hour_%282023%29-L1003785.jpg/1920px-Boat_passing_under_Elgin_Bridge_during_blue_hour_%282023%29-L1003785.jpg", "Elgin Bridge, Singapore", "Frank Schulenburg"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Esplanade_Theatres_on_the_Bay_Singapore_at_blue_hour.jpg/1920px-Esplanade_Theatres_on_the_Bay_Singapore_at_blue_hour.jpg", "Esplanade, Singapore", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/Marina_Bay_Sands_and_illuminated_polyhedral_building_Louis_Vuitton_over_the_water_at_blue_hour_with_pink_clouds_in_Singapore.jpg/1920px-Marina_Bay_Sands_and_illuminated_polyhedral_building_Louis_Vuitton_over_the_water_at_blue_hour_with_pink_clouds_in_Singapore.jpg", "Marina Bay Sands, Singapore", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Puente_Helix%2C_Marina_Bay%2C_Singapur%2C_2023-08-16%2C_DD_144-146_HDR.jpg/1920px-Puente_Helix%2C_Marina_Bay%2C_Singapur%2C_2023-08-16%2C_DD_144-146_HDR.jpg", "Helix Bridge, Singapore", "Diego Delso"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/d/df/Puente_Helix%2C_museo_ArtScience_y_hotel_Marina_Bay_Sands%2C_Marina_Bay%2C_Singapur%2C_2023-08-17%2C_DD_67-69_HDR.jpg/1920px-Puente_Helix%2C_museo_ArtScience_y_hotel_Marina_Bay_Sands%2C_Marina_Bay%2C_Singapur%2C_2023-08-17%2C_DD_67-69_HDR.jpg", "Helix Bridge, Singapore", "Diego Delso"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Supertree_Grove%2C_Gardens_by_the_Bay%2C_Singapore1.jpg/1920px-Supertree_Grove%2C_Gardens_by_the_Bay%2C_Singapore1.jpg", "Supertree Grove, Singapore", "Mustang Joe"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/6/67/2024-11-17-Lower_Manhattan-0593.jpg/1920px-2024-11-17-Lower_Manhattan-0593.jpg", "Lower Manhattan, New York", "Superbass"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/2024-11-18-Queensboro_Bridge-0601.jpg/1920px-2024-11-18-Queensboro_Bridge-0601.jpg", "Queensboro Bridge, New York", "Superbass"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/2024-11-19-Central_Park-0669.jpg/1920px-2024-11-19-Central_Park-0669.jpg", "Central Park, New York", "Superbass"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Brooklyn_Bridge_August_2017.jpg/1920px-Brooklyn_Bridge_August_2017.jpg", "Brooklyn Bridge, New York", "Arild Vågen"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/Brooklyn_Diner%2C_New_York_City_%282024%29-L1006207.jpg/1920px-Brooklyn_Diner%2C_New_York_City_%282024%29-L1006207.jpg", "Brooklyn Diner, New York", "Frank Schulenburg"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Midtown_Manhattan_from_Weehawken_September_2021_HDR.jpg/1920px-Midtown_Manhattan_from_Weehawken_September_2021_HDR.jpg", "Midtown Manhattan from Weehawken", "King of Hearts"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/Motorcyclist_in_Midtown_Manhattan-L1002704.jpg/1920px-Motorcyclist_in_Midtown_Manhattan-L1002704.jpg", "Midtown Manhattan, New York", "Frank Schulenburg"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Queensboro_Bridge_New_York_October_2016_003.jpg/1920px-Queensboro_Bridge_New_York_October_2016_003.jpg", "Queensboro Bridge at dusk, New York", "King of Hearts"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ad/WTC_Transportation_Hub_August_2017_01.jpg/1920px-WTC_Transportation_Hub_August_2017_01.jpg", "The Oculus, New York", "Arild Vågen"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Bukchon-ro_11-gil_street_with_hanok_houses_at_blue_hour_in_Bukchon_Hanok_Village_Seoul.jpg/1920px-Bukchon-ro_11-gil_street_with_hanok_houses_at_blue_hour_in_Bukchon_Hanok_Village_Seoul.jpg", "Bukchon, Seoul", "Basile Morin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/Gyeonghoeru_%28Royal_Banquet_Hall%29_at_Gyeongbokgung_Palace%2C_Seoul.jpg/1920px-Gyeonghoeru_%28Royal_Banquet_Hall%29_at_Gyeongbokgung_Palace%2C_Seoul.jpg", "Gyeongbokgung, Seoul", "Frank Schulenburg"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/1/12/CTA_Night.jpg/1920px-CTA_Night.jpg", "The L at night, Chicago", "Daniel Schwen"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Grant_Park%2C_Chicago%2C_Illinois%2C_Estados_Unidos%2C_2012-10-20%2C_DD_03.jpg/1920px-Grant_Park%2C_Chicago%2C_Illinois%2C_Estados_Unidos%2C_2012-10-20%2C_DD_03.jpg", "Grant Park, Chicago", "Diego Delso"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Jay_Pritzker_Pavilion%2C_Chicago%2C_Illinois%2C_Estados_Unidos%2C_2012-10-20%2C_DD_08.jpg/1920px-Jay_Pritzker_Pavilion%2C_Chicago%2C_Illinois%2C_Estados_Unidos%2C_2012-10-20%2C_DD_08.jpg", "Pritzker Pavilion, Chicago", "Diego Delso"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5e/Admiralty_Arch_at_Dusk%2C_London%2C_UK_-_Diliff.jpg/1920px-Admiralty_Arch_at_Dusk%2C_London%2C_UK_-_Diliff.jpg", "Admiralty Arch, London", "Diliff"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/Albert_Bridge_at_night%2C_London%2C_UK_-_Diliff.jpg/1920px-Albert_Bridge_at_night%2C_London%2C_UK_-_Diliff.jpg", "Albert Bridge, London", "Diliff"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Ayuntamiento_y_Shard%2C_Londres%2C_Inglaterra%2C_2014-08-11%2C_DD_076.JPG/1920px-Ayuntamiento_y_Shard%2C_Londres%2C_Inglaterra%2C_2014-08-11%2C_DD_076.JPG", "The Shard and City Hall, London", "Diego Delso"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/City_of_London_skyline_from_London_City_Hall_-_Oct_2008_-_Aligned.jpg/1920px-City_of_London_skyline_from_London_City_Hall_-_Oct_2008_-_Aligned.jpg", "City of London from the Thames", "David Iliff"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Hammersmith_Bridge_1%2C_London%2C_UK_-_April_2012.jpg/1920px-Hammersmith_Bridge_1%2C_London%2C_UK_-_April_2012.jpg", "Hammersmith Bridge, London", "Diliff"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/0/02/HMS_Belfast_with_rainbow.jpg/1920px-HMS_Belfast_with_rainbow.jpg", "HMS Belfast and Tower Bridge, London", "Dmitry A. Mottl"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/London_Skyline_from_Waterloo_Bridge%2C_London%2C_UK_-_Diliff.jpg/1920px-London_Skyline_from_Waterloo_Bridge%2C_London%2C_UK_-_Diliff.jpg", "The Thames from Waterloo Bridge, London", "Diliff"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/More_London_Office_Development_at_Dusk%2C_London%2C_UK_-_Diliff.jpg/1920px-More_London_Office_Development_at_Dusk%2C_London%2C_UK_-_Diliff.jpg", "More London at dusk", "Diliff"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Palace_of_Westminster_from_the_dome_on_Methodist_Central_Hall.jpg/1920px-Palace_of_Westminster_from_the_dome_on_Methodist_Central_Hall.jpg", "Westminster, London", "Colin"],
    ["https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Super_moon_over_City_of_London_from_Tate_Modern_2018-01-31_4.jpg/1920px-Super_moon_over_City_of_London_from_Tate_Modern_2018-01-31_4.jpg", "Supermoon over the City of London", "Colin"]
  ];
  // Tile colour for an app whose icon cannot be read.
  // App Store icons for common apps, used before the TV's own icon (which the TV may not let Home read).
  var STORE_ICONS = {
    "netflix": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/fa/55/b4/fa55b423-2631-0d22-b5b1-786f735e57c6/AppIcon-0-0-1x_U007epad-0-1-0-sRGB-0-85-220.png/256x256bb.jpg",
    "youtube": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/6c/4b/03/6c4b03a5-e5ed-bc74-e71f-e9f2bb3ec97b/logo_youtube_2024_q4_color-0-0-1x_U007emarketing-0-0-0-7-0-0-0-85-220.png/256x256bb.jpg",
    "prime video": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/0c/ed/f9/0cedf99c-1027-712a-004c-144de99133b1/AppIcon-0-0-1x_U007epad-0-1-0-0-85-220.png/256x256bb.jpg",
    "disney+": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/13/dc/aa/13dcaa23-7e06-6e7c-072e-710a2a31b88b/AppIcon-0-0-1x_U007emarketing-0-8-0-0-0-85-220.png/256x256bb.jpg",
    "hbo max": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/29/34/d1/2934d18a-6c09-e0ca-e38b-2e243c90fa8c/AppIcon-0-0-1x_U007epad-0-1-85-220.png/256x256bb.jpg",
    "max": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/29/34/d1/2934d18a-6c09-e0ca-e38b-2e243c90fa8c/AppIcon-0-0-1x_U007epad-0-1-85-220.png/256x256bb.jpg",
    "spotify": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/64/cd/17/64cd17f1-38e2-34d0-4c84-2237462a742c/AppIcon-0-0-1x_U007epad-0-1-0-0-85-220.png/256x256bb.jpg",
    "apple tv": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/a2/74/61/a274610a-1537-0429-df1b-afacfad5a478/tvCalistoga-0-0-1x_U007epad-0-1-0-sRGB-85-220.png/256x256bb.jpg",
    "twitch": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/2f/18/30/2f1830a3-850d-2348-ac3e-be27bfb7efcc/TwitchAppIcon-0-0-1x_U007epad-0-1-0-0-sRGB-0-0-0-85-220.png/256x256bb.jpg",
    "plex": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/e7/44/a4/e744a439-8a53-4870-a7ad-9b50fcdd6305/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/256x256bb.jpg",
    "smartthings": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/e4/47/77/e4477749-d5ff-cc4c-84c5-00aef7030bd9/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg",
    "rakuten tv": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/60/f0/df/60f0df92-43a2-c784-1497-76ba8ca67dd0/AppIcon.release-0-0-1x_U007emarketing-0-11-0-85-220.png/256x256bb.jpg",
    "pluto tv": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/78/f1/64/78f16413-9ad7-511d-f630-d76b875509ba/PTVAppIcon-0-0-1x_U007epad-0-1-0-0-85-220.png/256x256bb.jpg",
    "deezer": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/45/b5/6f/45b56f9d-ef6b-d4a3-1fcb-fa5e87e84c1a/AppIcon-0-0-1x_U007epad-0-11-0-0-85-220.png/256x256bb.jpg",
    "tidal": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/54/4c/54/544c5406-a939-3dc4-62d4-bf97fe0e873f/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg",
    "apple music": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ef/cf/1e/efcf1ef2-c20a-0363-c9eb-4f1de6bad7ec/musicValkyrie-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg",
    "crunchyroll": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/46/ca/2f/46ca2f65-a321-6c8b-fadf-ee1c2fe2ae1f/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg",
    "dazn": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/96/cf/77/96cf77fa-7cff-cc19-33b7-e3b27496d32e/AppIcon-0-0-1x_U007emarketing-0-8-0-0-85-220.png/256x256bb.jpg",
    "paramount+": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/7c/e1/04/7ce104de-173b-e7ad-5258-03253acf4b41/P_U002bINTLAppIcon-0-0-1x_U007emarketing-0-8-0-0-85-220.png/256x256bb.jpg",
    "jellyfin": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/74/8f/51/748f5190-1431-4c0b-358e-1b42822df922/AppIcon-0-0-1x_U007emarketing-0-8-0-0-85-220.png/256x256bb.jpg",
    "emby": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/fb/b8/b5/fbb8b5d0-da22-6670-6e23-43db78e19562/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg",
    "youtube kids": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/4d/f0/89/4df08914-0143-afc5-31ad-9096c2c6b9ce/logo_youtube_kids_2024_q4_color-0-0-1x_U007emarketing-0-0-0-7-0-0-0-85-220.png/256x256bb.jpg",
    "youtube music": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/c7/64/d3/c764d335-d622-11f4-da72-2838f643f1c9/logo_youtube_music_2024_q4_color-0-0-1x_U007emarketing-0-0-0-7-0-0-0-85-220.png/256x256bb.jpg",
    "joyn": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/b0/fc/46/b0fc462f-8857-6436-9633-ec9a944c723f/AppIcon-0-0-1x_U007epad-0-0-0-1-0-0-85-220.png/256x256bb.jpg",
    "wow": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/e0/d6/81/e0d6811e-d22f-7255-4cf2-18a23de7b76c/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg",
    "waipu.tv": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/04/dc/3b/04dc3b25-df51-17d0-a7ba-bede2e0ada82/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/256x256bb.jpg",
    "zattoo": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/50/47/ca/5047caea-4c57-e81e-4303-fe424e783a20/AppIcon-0-0-1x_U007epad-0-1-0-0-85-220.png/256x256bb.jpg",
    "rtl+": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/27/5d/35/275d3582-582b-d981-5cff-1ac5fa401805/AppIcon-0-0-1x_U007epad-0-1-85-220.png/256x256bb.jpg",
    "magentatv": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/dd/2e/99/dd2e991c-4116-ff86-3c26-7af32f53cbdf/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg",
    "ard mediathek": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/c4/77/ab/c477ab26-17ea-b2c2-1249-49f7bdddbce9/AppIcon-0-0-1x_U007epad-0-0-0-11-0-0-85-220.png/256x256bb.jpg",
    "zdf": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/3d/8c/70/3d8c70f9-f163-d3b0-f97b-8cd072127ea1/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg",
    "arte": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/0e/73/88/0e7388d1-c0fb-99f2-a7cd-1f8b2a66f5f1/ARTEAppIcon-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg",
    "amazon music": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/ce/a3/c6/cea3c6f6-a0ba-6204-7bf1-a9eeb8f78b86/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg",
    "facebook watch": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/07/92/43/0792432c-3d10-31d5-74cb-ca08d49b001f/Icon-Production-0-0-1x_U007epad-0-1-0-sRGB-85-220.png/256x256bb.jpg",
    "vimeo": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/8f/8a/9b/8f8a9b41-5910-013d-5053-4c3c2e985d85/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg",
    "ted": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/1a/a5/cc/1aa5cc2f-49cb-0148-222b-06a64995e92d/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/256x256bb.jpg",
    "steam link": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/8b/f1/60/8bf16027-4f91-3fdc-5bd3-e2cdbdce528f/AppIcon-0-0-1x_U007emarketing-0-5-85-220.png/256x256bb.jpg",
    "xbox": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/57/ec/c3/57ecc381-d729-e437-9e06-48e7766d35de/AppIcon-1x_U007epad-0-1-85-220-0.png/256x256bb.jpg",
    "hbo": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/29/34/d1/2934d18a-6c09-e0ca-e38b-2e243c90fa8c/AppIcon-0-0-1x_U007epad-0-1-85-220.png/256x256bb.jpg",
  };
  function storeIcon(name) {
    var n = name.toLowerCase();
    return STORE_ICONS[n] || STORE_ICONS[n.replace(/^amazon /, '')] || STORE_ICONS[n.replace(/ ?(tv|app)$/, '')];
  }
  var BRAND = { 'Netflix': '#e50914', 'YouTube': '#ff0033', 'Prime Video': '#00a8e1', 'Disney+': '#113ccf', 'HBO Max': '#5822b4', 'Max': '#002be7',
    'SkyShowtime': '#2d1e6b', 'Spotify': '#1db954', 'Apple TV': '#333a4d', 'Twitch': '#9146ff', 'Plex': '#e5a00d', 'Samsung TV Plus': '#1f6feb' };

  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('home.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('home.' + k, JSON.stringify(v)); } catch (e) { /* storage full: data is refetched */ } },
  };
  var getJSON = function (url, body) {
    var opts = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    return fetch(url, opts).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  };
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'show';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = ''; }, 4000);
  }

  // ---------- self-measurement, shown in All apps ----------
  var perf = { opened: 0, ready: 0, fps: 0, slow: 0 };
  var pending = 4; // library, apps, two catalogs
  function settled() {
    if (--pending === 0 && !perf.ready) {
      perf.ready = Date.now() - T0;
      store.set('perf', perf);
    }
  }
  // Frame times for 700 ms after each key press: how smooth moving around is.
  var frames = [];
  var sampling = 0;
  function sampleFrames() {
    if (!window.requestAnimationFrame) return;
    var until = Date.now() + 700;
    if (sampling) { sampling = until; return; }
    sampling = until;
    var last = 0;
    (function step(t) {
      if (last) frames.push(t - last);
      last = t;
      if (Date.now() < sampling) return requestAnimationFrame(step);
      sampling = 0;
      if (frames.length > 600) frames = frames.slice(-600);
      var sum = frames.reduce(function (a, b) { return a + b; }, 0);
      perf.fps = Math.round(1000 / (sum / frames.length));
      perf.slow = Math.round(100 * frames.filter(function (f) { return f > 50; }).length / frames.length);
      store.set('perf', perf);
    }(0));
    requestAnimationFrame(function (t) { last = t; });
  }
  function perfLine() {
    var mem = window.performance && performance.memory ? ' · ' + Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : '';
    var p = function (ms) { return ms ? (ms / 1000).toFixed(1) + ' s' : '…'; };
    return 'Home ' + VERSION + ' from ' + (window.HOME_SOURCE || 'local files') + ' · on screen in ' + p(perf.opened) +
      ', everything loaded in ' + p(perf.ready) + (perf.fps ? ' · moving around ~' + perf.fps + ' fps, ' + perf.slow + '% slow frames' : '') + mem + iconNote;
  }

  // ---------- rows and focus ----------
  var rows = [
    { id: 'continue', title: 'Continue watching', kind: 'wide', items: [] },
    { id: 'new', title: 'New episodes', kind: 'wide', items: [] },
    { id: 'soon', title: 'Coming this week', kind: 'wide', items: [] },
    { id: 'apps', title: 'Apps', kind: 'app', items: [] },
    { id: 'movies', title: 'Popular movies', kind: 'poster', items: [] },
    { id: 'series', title: 'Popular series', kind: 'poster', items: [] },
  ];
  var ROW = {};
  rows.forEach(function (r) { ROW[r.id] = r; });
  var focus = { row: 0, col: rows.map(function () { return 0; }) };

  function visibleRows() { return rows.filter(function (r) { return r.items.length; }); }

  function cardHTML(kind, item, i) {
    var img = item.image ? '<div class="img" style="background-image:url(\'' + esc(item.image) + '\')"></div>' : '';
    var mono = item.glyph ? '<span class="glyph">' + item.glyph + '</span>' : '<span class="mono">' + esc((item.title || '?').charAt(0)) + '</span>';
    var bar = item.progress ? '<div class="bar"><span style="width:' + Math.round(item.progress * 100) + '%"></span></div>' : '';
    var badge = item.badge ? '<span class="badge">' + esc(item.badge) + '</span>' : '';
    var label = kind === 'poster' ? '' : '<div class="label"><b>' + esc(item.title) + '</b>' + (item.sub ? '<small>' + esc(item.sub) + '</small>' : '') + '</div>';
    var cls = 'card ' + kind + (item.accent ? ' accent' : '') + (item.moving ? ' moving' : '') + (item.pinned ? ' pinned' : '') + (item.image ? '' : ' noimg');
    return '<div class="' + cls + '" data-i="' + i + '"' + (item.color ? ' style="--tile:' + item.color + '"' : '') + '>' +
      img + mono + bar + badge + label + '</div>';
  }

  // Images (local app icons, artwork) may be missing: fall back to the monogram when one fails.
  function checkIcons(root) {
    each(root.querySelectorAll('.card .img'), function (el) {
      var url = el.style.backgroundImage.slice(5, -2);
      var probe = new Image();
      probe.onerror = function () { el.parentNode.classList.add('noimg'); };
      probe.onload = function () { el.parentNode.classList.remove('noimg'); };
      probe.src = url;
    });
  }

  function render() {
    var vr = visibleRows();
    $('#rows').innerHTML = vr.map(function (row) {
      return '<section class="row" data-row="' + row.id + '"><h2>' + esc(row.title) + '</h2><div class="track">' +
        row.items.map(function (it, i) { return cardHTML(row.kind, it, i); }).join('') + '</div></section>';
    }).join('');
    checkIcons($('#rows'));
    applyFocus();
    if (!perf.opened && vr.length) perf.opened = Date.now() - T0;
  }

  // Up from the top row reaches the magnifier just above it.
  var atSearch = false;
  var searchBtn = document.createElement('span');
  searchBtn.id = 'search-btn';
  searchBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/></svg><b>Search</b>';
  $('#stage').appendChild(searchBtn);
  var SEARCH_INFO = { title: 'Search', meta: 'Films and series', desc: 'Type a title with the on-screen keyboard to see the year, rating and story.' };

  function applyFocus() {
    var vr = visibleRows();
    searchBtn.classList.toggle('focus', atSearch);
    $('#rows').classList.toggle('dim', atSearch);
    if (!vr.length) return;
    focus.row = Math.min(focus.row, vr.length - 1);
    var sections = document.querySelectorAll('.row');
    each(sections, function (sec, r) {
      var row = vr[r];
      var idx = rows.indexOf(row);
      var col = Math.min(focus.col[idx], row.items.length - 1);
      focus.col[idx] = col;
      sec.classList.toggle('active', r === focus.row);
      sec.classList.toggle('past', r < focus.row);
      var cards = sec.querySelectorAll('.card');
      each(cards, function (c, i) { c.classList.toggle('focus', !atSearch && r === focus.row && i === col); });
      // keep the focused card in view: scroll the track so it sits at the left edge, never past the end
      var track = sec.querySelector('.track');
      var max = Math.max(0, track.scrollWidth - sec.clientWidth);
      var x = Math.min(Math.max(0, cards[col].offsetLeft - cards[0].offsetLeft), max);
      track.style.transform = 'translateX(' + (-x) + 'px)';
    });
    var active = sections[focus.row];
    $('#rows').style.transform = 'translateY(' + (-(active.offsetTop - sections[0].offsetTop)) + 'px)';
    showInfo(atSearch ? SEARCH_INFO : current());
  }

  function current() {
    var row = visibleRows()[focus.row];
    return row ? row.items[focus.col[rows.indexOf(row)]] : null;
  }

  var bdFront = true;
  var bdTimer;
  // Apps, Search and Settings have no picture of their own: they get a photo of the hour instead of the bare sky.
  function scene() {
    var all = PHOTOS_JAPAN.concat(PHOTOS_CITIES);
    var p = all[Math.floor(Date.now() / 3600000) % all.length];
    return { src: p[0], credit: p[1] + ' · Photo: ' + p[2] + ', Wikimedia Commons' };
  }
  function showInfo(item) {
    if (!item) return;
    var sc = item.backdrop ? null : scene();
    $('#info-title').textContent = item.title || '';
    $('#info-meta').textContent = 'meta' in item ? item.meta : item.sub || '';
    $('#info-desc').textContent = item.desc || (sc ? sc.credit : '');
    $('#info-desc').classList.toggle('credit', !item.desc && !!sc);
    $('#backdrop').classList.toggle('scene', !!sc);
    clearTimeout(bdTimer);
    if (isIdle()) return; // the idle slideshow owns the backdrop
    // wait until focus settles so fast scrolling does not download every backdrop
    bdTimer = setTimeout(function () { setBackdrop(sc ? sc.src : item.backdrop); }, 350);
  }

  function setBackdrop(url, shown) {
    var a = $('#bd-a'), b = $('#bd-b');
    var next = bdFront ? b : a, prev = bdFront ? a : b;
    if (!url) { a.classList.remove('on'); b.classList.remove('on'); $('#backdrop').classList.remove('has'); return; }
    var img = new Image();
    img.onload = function () {
      next.style.backgroundImage = 'url("' + url + '")';
      next.classList.add('on');
      prev.classList.remove('on');
      $('#backdrop').classList.add('has');
      bdFront = !bdFront;
      if (shown) shown();
    };
    img.src = url;
  }

  // ---------- keys ----------
  // OK is acted on when released, so holding it (650 ms) can mean something else: edit an app tile.
  var KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13, BACK: 10009, BACKSPACE: 8, ESC: 27 };
  var NAV = [KEY.LEFT, KEY.UP, KEY.RIGHT, KEY.DOWN, KEY.BACK, KEY.BACKSPACE, KEY.ESC];
  var overlay = null; // { key: function (code, long) } while a panel is open
  var held = null; // null, a pending long-press timer, or 'fired'

  function isBack(code) { return code === KEY.BACK || code === KEY.ESC || code === KEY.BACKSPACE; }

  document.addEventListener('keydown', function (e) {
    var code = e.keyCode;
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return; // the on-screen keyboard has it
    if (code !== KEY.ENTER && NAV.indexOf(code) < 0) return;
    e.preventDefault();
    if (isIdle()) { if (code !== KEY.ENTER) wake(); else held = 'fired'; return; } // the first press only wakes
    wake();
    sampleFrames();
    if (code !== KEY.ENTER) return press(code, false);
    if (held !== null) return; // auto-repeat while OK is held
    held = setTimeout(function () { held = 'fired'; press(KEY.ENTER, true); }, 650);
  });
  document.addEventListener('keyup', function (e) {
    if (e.keyCode !== KEY.ENTER) return;
    var wasIdle = held === 'fired' && isIdle();
    if (held !== null && held !== 'fired') { clearTimeout(held); press(KEY.ENTER, false); }
    held = null;
    if (wasIdle) wake();
  });

  function press(code, long) {
    if (overlay) return overlay.key(code, long);
    if (moving) return moveKey(code);
    if (atSearch) {
      if (code === KEY.DOWN) { atSearch = false; applyFocus(); } else if (code === KEY.ENTER) showSearch();
      return;
    }
    if (code === KEY.UP && focus.row === 0) { atSearch = true; return applyFocus(); }
    switch (code) {
      case KEY.LEFT: return move(0, -1);
      case KEY.RIGHT: return move(0, 1);
      case KEY.UP: return move(-1, 0);
      case KEY.DOWN: return move(1, 0);
      case KEY.ENTER: {
        var it = current();
        if (!it) return;
        if (long && byKey[it.key]) return appMenu(it);
        if (it.action) it.action();
      }
    }
  }

  function move(dr, dc) {
    var vr = visibleRows();
    if (!vr.length) return;
    if (dr) focus.row = Math.max(0, Math.min(vr.length - 1, focus.row + dr));
    if (dc) {
      var idx = rows.indexOf(vr[focus.row]);
      focus.col[idx] = Math.max(0, Math.min(vr[focus.row].items.length - 1, focus.col[idx] + dc));
    }
    applyFocus();
  }

  function openOverlay(html, key, cls) {
    overlay = { key: key };
    var o = $('#overlay');
    o.className = cls || '';
    o.innerHTML = html;
    o.hidden = false;
  }
  function closeOverlay() {
    clearInterval(pollTimer);
    overlay = null;
    $('#overlay').hidden = true;
    $('#overlay').innerHTML = '';
  }

  // ---------- idle: the rows sink, the clock takes the sky over a slow slideshow of backdrops ----------
  var idleTimer, slideTimer, lastSlide;
  var IDLE_MS = DEMO && params.has('idle') ? 0 : 180000;
  function isIdle() { return document.body.classList.contains('idle'); }
  function wake() {
    if (isIdle()) {
      document.body.classList.remove('idle');
      clearInterval(slideTimer);
      $('#idle-cap').textContent = '';
      showInfo(current());
    }
    clearTimeout(idleTimer);
    idleTimer = setTimeout(sleep, IDLE_MS);
  }
  // Idle weather line under the date, shown only on the idle screen.
  var idleWx = document.createElement('div');
  idleWx.id = 'idle-wx';
  $('#clockbox').appendChild(idleWx);
  function sleep() {
    if (overlay) return wake();
    clearInterval(slideTimer);
    document.body.classList.add('idle');
    slide();
    slideTimer = setInterval(slide, 20000);
  }
  // Photos are dealt from a shuffled deck so none repeats until all have been shown.
  var deck = [];
  function nextPhoto() {
    if (!deck.length) {
      var mode = idleMode();
      deck = (mode === 'japan' ? PHOTOS_JAPAN : mode === 'cities' ? PHOTOS_CITIES : PHOTOS_JAPAN.concat(PHOTOS_CITIES)).slice();
      for (var i = deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    }
    var p = deck.pop();
    return { src: p[0], cap: p[1] + ' · Photo: ' + p[2] + ', Wikimedia Commons' };
  }
  function nextShow() {
    var seen = {};
    var pool = [];
    rows.forEach(function (r) {
      r.items.forEach(function (it) {
        if (it.backdrop && !seen[it.backdrop] && it.backdrop !== lastSlide) { seen[it.backdrop] = 1; pool.push(it); }
      });
    });
    if (!pool.length) return null;
    var it = pool[Math.floor(Math.random() * pool.length)];
    return { src: it.backdrop, cap: it.title };
  }
  function slide() {
    var mode = idleMode();
    document.body.classList.toggle('nightmode', isNight());
    if (isNight()) { $('#idle-cap').textContent = ''; return setBackdrop(null); }
    var pick = mode === 'shows' || (mode === 'both' && Math.random() < 0.5) ? nextShow() || nextPhoto() : nextPhoto();
    lastSlide = pick.src;
    document.body.classList.toggle('photo', pick.cap.indexOf('Photo:') > 0);
    setBackdrop(pick.src, function () { if (isIdle()) $('#idle-cap').textContent = pick.cap; });
  }

  // ---------- clock and sky ----------
  var weatherNow = null;
  function tick() {
    var now = new Date();
    if (params.get('hour')) now.setHours(+params.get('hour'), 30);
    $('#clock').textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    $('#date').textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    paintSky(now.getHours() + now.getMinutes() / 60);
  }

  // Sky colours by hour: [hour, top colour, horizon colour]. Interpolated between stops.
  var SKY = [
    [0, '#070b1c', '#121a35'], [5, '#0d1430', '#2a2c55'], [6.5, '#33406f', '#e8916a'], [8, '#4f7fc4', '#bcd6ee'],
    [12, '#3c78c8', '#a9d1f2'], [16.5, '#4d74b8', '#e7c79a'], [18.5, '#3b3570', '#f08a5d'], [19.8, '#1d2050', '#b4507a'],
    [21, '#0c1129', '#2b2551'], [24, '#070b1c', '#121a35'],
  ];
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(a, b, t) { var x = hex(a), y = hex(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(',') + ')'; }
  function paintSky(h) {
    var i = 0;
    while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++;
    var s = SKY[i], e = SKY[i + 1], t = (h - s[0]) / (e[0] - s[0]);
    var sky = $('#sky');
    sky.style.setProperty('--sky-top', mix(s[1], e[1], t));
    sky.style.setProperty('--sky-low', mix(s[2], e[2], t));
    // sun by day, moon by night: an arc across the window
    var day = h >= 6 && h < 20.5;
    var p = day ? (h - 6) / 14.5 : ((h + 24 - 20.5) % 24) / 9.5;
    sky.style.setProperty('--sun-x', (8 + p * 84).toFixed(1) + '%');
    sky.style.setProperty('--sun-y', (56 - Math.sin(p * Math.PI) * 42).toFixed(1) + '%');
    sky.classList.toggle('night', !day);
    var code = weatherNow ? weatherNow.code : 0;
    sky.classList.toggle('overcast', code >= 3 && code < 45);
    sky.classList.toggle('wet', code >= 45);
  }

  // ---------- weather ----------
  var WMO = [[0, 'Clear', 'sun'], [1, 'Mostly clear', 'sun'], [2, 'Partly cloudy', 'partly'], [3, 'Overcast', 'cloud'],
    [45, 'Fog', 'fog'], [51, 'Drizzle', 'rain'], [61, 'Rain', 'rain'], [71, 'Snow', 'snow'], [80, 'Showers', 'rain'],
    [85, 'Snow showers', 'snow'], [95, 'Thunderstorm', 'storm']];
  var ICONS = {
    sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
    partly: '<path d="M8 6.5V5M3.6 8.6l1 .8M12.4 8.6l-1 .8"/><path d="M5.5 12a3 3 0 0 1 5.4-1.9"/><path d="M8 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.5A2.8 2.8 0 0 0 8 19z"/>',
    cloud: '<path d="M7 18.5h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 18.5z"/>',
    fog: '<path d="M4 9h16M6 13h14M4 17h12"/>',
    rain: '<path d="M7 15.5h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 15.5z"/><path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>',
    snow: '<path d="M7 15.5h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 15.5z"/><path d="M9 19h.01M13 20h.01M17 19h.01"/>',
    storm: '<path d="M7 15.5h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 15.5z"/><path d="M12.5 15l-2 3.5h3l-2 3.5"/>',
  };
  function describe(code, isDay) {
    var w = WMO[0];
    for (var i = 0; i < WMO.length; i++) if (code >= WMO[i][0]) w = WMO[i];
    var icon = w[2] === 'sun' && !isDay ? 'moon' : w[2] === 'partly' && !isDay ? 'cloud' : w[2];
    return { text: w[1], icon: icon };
  }
  function svg(icon) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[icon] + '</svg>'; }
  function showWeather(w) {
    weatherNow = w;
    var d = describe(w.code, w.isDay);
    $('#w-icon').innerHTML = svg(d.icon);
    $('#w-temp').textContent = Math.round(w.temp) + '°';
    $('#w-text').textContent = d.text + (w.city ? ' · ' + w.city : '');
    // the next hours, then tomorrow
    $('#w-fore').innerHTML = (w.hours || []).map(function (h) {
      return '<div class="fc"><small>' + esc(h.label) + '</small>' + svg(describe(h.code, h.isDay).icon) + '<b>' + Math.round(h.temp) + '°</b></div>';
    }).join('') + (w.tomorrow ? '<div class="fc tmrw"><small>Tomorrow</small>' + svg(describe(w.tomorrow.code, 1).icon) +
      '<b>' + Math.round(w.tomorrow.lo) + '°<i>/</i>' + Math.round(w.tomorrow.hi) + '°</b></div>' : '');
    $('#wx').hidden = false;
    idleWx.innerHTML = svg(d.icon) + '<b>' + Math.round(w.temp) + '°</b>' + esc(d.text) +
      (w.tomorrow ? '<i>Tomorrow ' + Math.round(w.tomorrow.lo) + '° / ' + Math.round(w.tomorrow.hi) + '°</i>' : '');
    tick();
  }
  function loadWeather() {
    if (DEMO) {
      return showWeather({ temp: 6.4, code: params.get('wcode') ? +params.get('wcode') : 2, isDay: 1, city: 'Munich',
        hours: [{ label: '18:00', code: 3, isDay: 1, temp: 5 }, { label: '21:00', code: 61, isDay: 0, temp: 3 }, { label: '00:00', code: 0, isDay: 0, temp: 1 }],
        tomorrow: { lo: 0, hi: 7, code: 2 } });
    }
    var place = store.get('place', null); // chosen in Settings; otherwise from the internet address, kept for a day
    var geo = place || store.get('geo', null);
    var geoP = place || (geo && Date.now() - geo.at < 86400000) ? Promise.resolve(geo)
      : getJSON('https://get.geojs.io/v1/ip/geo.json').then(function (g) {
        var v = { lat: +g.latitude, lon: +g.longitude, city: g.city, at: Date.now() };
        store.set('geo', v);
        return v;
      });
    geoP.then(function (g) {
      return getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + g.lat + '&longitude=' + g.lon +
        '&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day' +
        '&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=3&timezone=auto')
        .then(function (r) {
          var now = r.current.time.slice(0, 13); // 'YYYY-MM-DDTHH', the TV's local time
          var at = r.hourly.time.findIndex(function (t) { return t.slice(0, 13) === now; });
          var hours = at < 0 ? [] : [3, 6, 9].map(function (n) {
            var i = at + n;
            return { label: r.hourly.time[i].slice(11, 16), code: r.hourly.weather_code[i], isDay: r.hourly.is_day[i], temp: r.hourly.temperature_2m[i] };
          });
          showWeather({ temp: r.current.temperature_2m, code: r.current.weather_code, isDay: r.current.is_day, city: g.city, hours: hours,
            tomorrow: { lo: r.daily.temperature_2m_min[1], hi: r.daily.temperature_2m_max[1], code: r.daily.weather_code[1] } });
        });
    }).catch(function () { /* no weather is fine; the clock still works */ });
  }

  // ---------- TizenBrew modules and Samsung apps ----------
  var IS_APP = (function () {
    try { return /^TvHomeSky1\./.test(tizen.application.getCurrentApplication().appInfo.id); } catch (e) { return false; }
  }());
  var TIZENBREW_ID = 'xvvl3S1bvH.TizenBrewStandalone';
  // Used when TizenBrew's service is not running to list its modules.
  var KNOWN_MODULES = [{ appName: 'TizenTube', fullName: 'npm/@foxreis/tizentube' }];
  // Modules Home no longer shows: Stremio Kai (replaced by Nuvio) and Nuvio's module (its site is gone).
  var DROPPED_MODULES = /ITzAkai\/kai|NuvioTVTizen/i;
  // TizenTube is YouTube without ads: it takes the YouTube tile, and Samsung's YouTube app is left out.
  var TIZENTUBE = /tizentube/i;
  var MODULE_COLORS = ['#7b5cff', '#ff3b3b', '#1db954', '#f5a623', '#00a8e1'];
  var modules = [];
  var ws;
  var native = null; // installed Samsung apps once read
  var allApps = []; // every launchable app, in All apps order
  var byKey = {};

  function connectTizenBrew() {
    if (DEMO) {
      modules = KNOWN_MODULES;
      return buildApps();
    }
    var done = false;
    var fallback = function () {
      if (done) return;
      done = true;
      if (IS_APP) modules = KNOWN_MODULES;
      buildApps();
    };
    setTimeout(fallback, 2500);
    try { ws = new WebSocket('ws://localhost:8081'); } catch (e) { return fallback(); }
    ws.onopen = function () { ws.send(JSON.stringify({ type: 4 })); };
    ws.onmessage = function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.type !== 4) return;
      if (msg.payload === null) { setTimeout(function () { ws.send(JSON.stringify({ type: 4 })); }, 500); return; }
      done = true;
      modules = (msg.payload || []).filter(function (m) { return m.fullName.indexOf('tv-home') < 0 && !DROPPED_MODULES.test(m.fullName); });
      buildApps();
    };
    ws.onerror = fallback;
  }

  function launchModule(m) {
    if (DEMO) return toast('Opening ' + m.appName);
    if (IS_APP) return openInTizenBrew(m);
    // Same steps as TizenBrew's own module list (tizenbrew-ui Modules.jsx).
    (m.keys || []).forEach(function (k) { try { tizen.tvinputdevice.registerKey(k); } catch (e) { /* key not on remote */ } });
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 5, payload: m }));
    if (!m.evaluateScriptOnDocumentStart && m.appPath) location.href = m.appPath;
  }

  // TizenBrew opens a module named in its app-control data (tizenbrew-ui WebSocketClient.js onOpen).
  function openInTizenBrew(m) {
    var data = [];
    if (m) {
      var cut = m.fullName.indexOf('/');
      data = [new tizen.ApplicationControlData('module', [JSON.stringify({ moduleType: m.fullName.slice(0, cut), moduleName: m.fullName.slice(cut + 1), args: '' })])];
    }
    try {
      tizen.application.launchAppControl(new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view', null, null, null, data),
        TIZENBREW_ID, function () {}, function () { toast('TizenBrew could not be opened.'); });
    } catch (e) { toast('TizenBrew could not be opened.'); }
  }

  // Titles play in the installed Nuvio TV app (github.com/NuvioMedia/NuvioTVSmart, Tizen WGT), which opens
  // a title's page from a nuvio:// link in the app control's contentTarget (NuvioWeb launchDeepLink.js).
  var NUVIO_ID = 'NuvioTV001.NuvioTV';
  function openNuvio(type, id) {
    if (DEMO) return toast('Opening Nuvio');
    var link = id && (type === 'movie' || type === 'series') ? 'nuvio://' + type + '/' + id : null;
    var fail = function () { toast('Install Nuvio TV on this TV to play from here.'); };
    try {
      tizen.application.launchAppControl(new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view', link, null, null,
        link ? [new tizen.ApplicationControlData('contentTarget', [link])] : []), NUVIO_ID, function () {}, fail);
    } catch (e) { fail(); }
  }
  function play(type, id) { return function () { openNuvio(type, id); }; }

  // Back to Home after an app closes. Samsung sends you to its own screen when an app exits, so Home
  // watches the app it opened and comes back once it has closed, unless another app was opened meanwhile.
  function launchApp(id, name) {
    if (DEMO) return toast('Opening ' + name);
    try {
      tizen.application.launch(id, null, function () { toast(name + ' could not be opened.'); });
    } catch (e) {
      toast(name + ' could not be opened.');
    }
  }

  function readNative(done) {
    if (native) return done();
    if (DEMO) {
      native = [['Netflix', '#e50914'], ['YouTube', '#ff0033'], ['Prime Video', '#00a8e1'], ['Disney+', '#113ccf'], ['Spotify', '#1db954'],
        ['Internet', '#5b6b8c'], ['Gallery', '#8a5cf5'], ['Apple TV', '#333a4d'], ['Twitch', '#9146ff'], ['SmartThings', '#2f80ed'],
        ['Samsung TV Plus', '#1f6feb'], ['e-Manual', '#4a5677'], ['Universal Guide', '#6b5bd6'], ['Media Player', '#3a7a6a']]
        .map(function (a) { return { id: a[0], name: a[0], color: a[1], icon: storeIcon(a[0]) }; });
      return done();
    }
    if (!window.tizen || !tizen.application) { native = []; return done(); }
    tizen.application.getAppsInfo(function (list) {
      var own = tizen.application.getCurrentApplication().appInfo.id;
      native = list.filter(function (a) { return a.show !== false && a.id !== own && a.id !== TIZENBREW_ID && a.name && (store.get('system', false) || !isSystemPart(a)); })
        .map(function (a) { return { id: a.id, name: a.name, icon: storeIcon(a.name) || a.iconPath, tvIcon: a.iconPath, color: BRAND[a.name] }; });
      diagnoseIcons();
      done();
    }, function () { native = []; done(); });
  }

  // The TV lists its own background parts as apps ("App", "AgingApp", "RM survey popup"...). Real apps
  // have an icon and a plain name; these have no icon, a package-id name, or a name that says what they are.
  var SYSTEM_WORDS = /\b(service|popup|pop-up|survey|status|agent|daemon|aging|test|helper|notification|installer|updater|widget|overlay)\b/i;
  function isSystemPart(a) {
    if (storeIcon(a.name)) return false;
    return !a.iconPath || /^apps?$/i.test(a.name) && !/^apps$/i.test(a.name) || SYSTEM_WORDS.test(a.name) || /^aging/i.test(a.name) ||
      /^[\w-]+(\.[\w-]+){2,}$|^\w+_\w+$/.test(a.name);
  }

  // What happens with the TV's own icons, shown in All apps so the reason can be read off the screen.
  var iconNote = '';
  function diagnoseIcons() {
    var withIcon = native.filter(function (a) { return a.tvIcon; });
    if (!withIcon.length) { iconNote = ' · TV gives no app icons'; return; }
    var ok = 0, done = 0, sample = withIcon[0].tvIcon;
    withIcon.slice(0, 8).forEach(function (a) {
      var img = new Image();
      img.onload = function () { ok++; fin(); };
      img.onerror = fin;
      img.src = a.tvIcon;
    });
    function fin() { if (++done === Math.min(8, withIcon.length)) iconNote = ' · TV icons ' + ok + '/' + done + ' load (' + sample + ')'; }
  }

  function buildApps() {
    readNative(function () {
      var favs = native.slice().sort(function (a, b) {
        var fa = FAVOURITE_APPS.indexOf(a.name), fb = FAVOURITE_APPS.indexOf(b.name);
        return (fa < 0 ? 99 : fa) - (fb < 0 ? 99 : fb) || a.name.localeCompare(b.name);
      });
      var tube = modules.filter(function (m) { return TIZENTUBE.test(m.fullName); })[0];
      allApps = modules.map(function (m, i) {
        if (m === tube) return { key: 'm:' + m.fullName, title: 'YouTube', sub: 'No ads (TizenTube)', image: storeIcon('YouTube'), color: BRAND.YouTube, action: function () { launchModule(m); } };
        return { key: 'm:' + m.fullName, title: m.appName, sub: 'TizenBrew', color: MODULE_COLORS[i % MODULE_COLORS.length], action: function () { launchModule(m); } };
      });
      // a saved Apps row that had Samsung's YouTube gets TizenTube in its place
      var stockTube = native.filter(function (a) { return a.name === 'YouTube'; })[0];
      tubeSwap = tube && stockTube ? { from: 'a:' + stockTube.id, to: 'm:' + tube.fullName } : null;
      if (tube) favs = favs.filter(function (a) { return a !== stockTube; });
      if (IS_APP || DEMO) {
        allApps.push({ key: 'tb', title: 'TizenBrew', sub: 'App', color: '#3a4366', action: function () { if (DEMO) toast('Opening TizenBrew'); else openInTizenBrew(null); } });
      }
      var hidden = store.get('hidden', []);
      favs = favs.filter(function (a) { return hidden.indexOf('a:' + a.id) < 0; });
      favs.forEach(function (a) {
        allApps.push({ key: 'a:' + a.id, title: a.name, sub: 'App', image: a.icon, color: a.color, action: function () { launchApp(a.id, a.name); } });
      });
      byKey = {};
      allApps.forEach(function (it) { it.meta = 'Hold OK to move or remove'; byKey[it.key] = it; });
      hiddenCount = hidden.length;
      refreshApps();
      if (!buildApps.counted) { buildApps.counted = true; settled(); }
    });
  }

  var hiddenCount = 0;
  var tubeSwap = null;
  function hideApp(key) {
    var hidden = store.get('hidden', []);
    hidden.push(key);
    store.set('hidden', hidden);
    savePinned(pinned().filter(function (k) { return k !== key; }));
    toast(byKey[key].title + ' hidden. Settings can show hidden apps again.');
    buildApps();
  }

  // The Apps row: what you pinned (hold OK on a tile to move or remove it; add more from All apps).
  var moving = null; // key of the tile being moved
  function pinned() {
    var saved = store.get('pinned', null);
    var keys = saved || allApps.slice(0, DEFAULT_PINNED).map(function (it) { return it.key; });
    if (tubeSwap) keys = keys.map(function (k) { return k === tubeSwap.from ? tubeSwap.to : k; });
    return keys.filter(function (k, i) { return byKey[k] && keys.indexOf(k) === i; });
  }
  function savePinned(keys) { store.set('pinned', keys); }
  function refreshApps() {
    var keys = pinned();
    ROW.apps.items = keys.map(function (k) {
      var it = byKey[k];
      it.moving = moving === k;
      return it;
    }).concat([{ key: 'all', title: 'All apps', sub: allApps.length + ' apps', meta: 'Every app on the TV, and pin the ones you use',
      color: '#262d44', glyph: '<svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>', action: showAllApps },
      { key: 'settings', title: 'Settings', sub: 'Idle screen', meta: 'Choose what the idle screen shows', color: '#262d44',
        glyph: '<svg viewBox="0 0 24 24" style="fill:none"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>', action: showSettings }]);
    render();
  }

  // A small list panel: options are [label, function or null]; mark is the index shown as chosen.
  function menu(title, options, mark, after) {
    var sel = mark || 0;
    var draw = function () {
      openOverlay('<div class="panel menu"><h2>' + esc(title) + '</h2><ul>' + options.map(function (o, i) {
        return '<li class="' + (i === sel ? 'on' : '') + (i === mark ? ' mark' : '') + '">' + esc(o[0]) + '</li>';
      }).join('') + '</ul></div>', function (code) {
        if (code === KEY.UP) { sel = Math.max(0, sel - 1); draw(); } else if (code === KEY.DOWN) { sel = Math.min(options.length - 1, sel + 1); draw(); } else if (code === KEY.ENTER) {
          closeOverlay();
          if (options[sel][1]) options[sel][1]();
          if (after) after();
        } else if (isBack(code)) { closeOverlay(); if (after) after(); }
      });
    };
    draw();
  }
  function appMenu(it) {
    menu(it.title, pinned().indexOf(it.key) >= 0
      ? [['Move', function () { startMove(it.key); }], ['Remove from Apps', function () { unpin(it.key); }], ['Cancel', null]]
      : [['Add to Apps', function () { pin(it.key); }], ['Cancel', null]]);
  }
  // Settings: what the idle screen shows.
  var IDLE_MODES = [['photos', 'Photos of Japan and big cities'], ['japan', 'Photos of Japan'], ['cities', 'Photos of big cities'],
    ['shows', 'Your shows and films'], ['both', 'Photos and your shows, mixed']];
  function nightOn() { return store.get('night', true); }
  // Night: 23:00 to 06:00 the idle screen is only a dim clock.
  function isNight() {
    var h = params.get('hour') ? +params.get('hour') : new Date().getHours();
    return nightOn() && (h >= 23 || h < 6);
  }
  function idleMode() { return store.get('idlemode', 'photos'); }
  function showSettings() {
    var now = Math.max(0, IDLE_MODES.map(function (m) { return m[0]; }).indexOf(idleMode()));
    var opts = [['Idle screen: ' + IDLE_MODES[now][1], function () {
      menu('Idle screen', IDLE_MODES.map(function (m) {
        return [m[1], function () { store.set('idlemode', m[0]); deck = []; toast('Idle screen: ' + m[1] + '. Here is a preview; any key returns.'); sleep(); }];
      }), now);
    }]];
    opts.push(['Night mode: ' + (nightOn() ? 'on' : 'off') + ' · dim clock 23:00–06:00', function () {
      store.set('night', !nightOn());
      toast('Night mode ' + (nightOn() ? 'on' : 'off') + '.');
    }]);
    var place = store.get('place', null);
    opts.push(['Weather place: ' + (place ? place.city : 'automatic'), function () {
      menu('Weather place', [['Type a city or town', showPlace], ['Automatic, from the internet connection', function () {
        store.set('place', null);
        loadWeather();
        toast('Weather follows the internet connection again.');
      }], ['Cancel', null]], place ? undefined : 1);
    }]);
    opts.push([(store.get('system', false) ? 'Hide' : 'Show') + ' the TV\'s system parts in All apps', function () {
      store.set('system', !store.get('system', false));
      native = null;
      buildApps();
      toast(store.get('system', false) ? 'All apps now lists everything the TV reports.' : 'System parts are hidden again.');
    }]);
    if (hiddenCount) {
      opts.push(['Show ' + hiddenCount + ' hidden app' + (hiddenCount > 1 ? 's' : '') + ' again', function () {
        store.set('hidden', []);
        buildApps();
        toast('Hidden apps are back in All apps.');
      }]);
    }
    opts.push(['Close', null]);
    menu('Settings', opts);
  }
  // Weather place by hand: the internet address can point at the provider's city.
  function showPlace() {
    openOverlay('<div class="search"><h2>Weather place</h2><input id="q" type="search" autocomplete="off" placeholder="City or town">' +
      '<p class="hint" id="s-info">Type the name, then Done.</p></div>', function (code) {
      if (isBack(code)) closeOverlay(); else if (code === KEY.ENTER) input.focus();
    }, 'solid');
    var input = $('#q');
    var say = function (t) { if ($('#s-info')) $('#s-info').textContent = t; };
    function run() {
      var q = input.value.trim();
      input.blur();
      if (!q) return;
      say('Looking up “' + q + '”…');
      getJSON('https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name=' + encodeURIComponent(q)).then(function (r) {
        var found = r.results || [];
        if (!found.length) return say('No place called “' + q + '” was found. Check the spelling and press OK to try again.');
        if (!$('#s-info')) return; // closed meanwhile
        closeOverlay();
        menu('Which one?', found.map(function (p) {
          return [[p.name, p.admin1, p.country].filter(Boolean).join(', '), function () {
            store.set('place', { lat: p.latitude, lon: p.longitude, city: p.name });
            loadWeather();
            toast('Weather now shows ' + p.name + '.');
          }];
        }).concat([['Cancel', null]]));
      }).catch(function () { say('Could not look that up. Check the internet connection and press OK to try again.'); });
    }
    input.addEventListener('keydown', function (e) {
      if (e.keyCode === KEY.ENTER || e.keyCode === IME_DONE) { e.preventDefault(); run(); }
      else if (e.keyCode === IME_CANCEL || e.keyCode === KEY.BACK) { input.blur(); }
    });
    setTimeout(function () { input.focus(); }, 50);
    if (DEMO && params.get('q')) { input.value = params.get('q'); run(); }
  }
  function pin(key) {
    var keys = pinned();
    if (keys.indexOf(key) < 0) keys.push(key);
    savePinned(keys);
    refreshApps();
    toast(byKey[key].title + ' added to Apps.');
  }
  function unpin(key) {
    savePinned(pinned().filter(function (k) { return k !== key; }));
    refreshApps();
    toast(byKey[key].title + ' removed from Apps. Find it again in All apps.');
  }
  function startMove(key) {
    moving = key;
    refreshApps();
    toast('Use left and right to move it. OK when done.');
  }
  function moveKey(code) {
    var keys = pinned();
    var i = keys.indexOf(moving);
    var appsIdx = rows.indexOf(ROW.apps);
    if (code === KEY.LEFT || code === KEY.RIGHT) {
      var j = i + (code === KEY.LEFT ? -1 : 1);
      if (j < 0 || j >= keys.length) return;
      keys[i] = keys[j];
      keys[j] = moving;
      savePinned(keys);
      focus.col[appsIdx] = j;
      refreshApps();
    } else if (code === KEY.ENTER || isBack(code)) {
      moving = null;
      refreshApps();
    }
  }

  // All apps: a grid of every app. OK opens it, holding OK adds it to or removes it from the Apps row.
  var GRID_COLS = 6;
  function showAllApps(start) {
    var sel = Math.min(start || 0, allApps.length - 1);
    var keys = pinned();
    openOverlay('<div class="allapps"><h2>All apps</h2><p class="hint">OK opens · hold OK to add it to your Apps row or hide it</p>' +
      '<div class="gridwin"><div class="grid">' + allApps.map(function (it, i) {
        return cardHTML('app', { title: it.title, image: it.image, color: it.color, pinned: keys.indexOf(it.key) >= 0 }, i);
      }).join('') + '</div></div><p class="diag">' + esc(perfLine()) + '</p></div>', function (code, long) {
      if (isBack(code)) return closeOverlay();
      if (code === KEY.ENTER) {
        var it = allApps[sel];
        if (!it) return;
        if (!long) { closeOverlay(); return it.action(); }
        var here = sel;
        var isPinned = pinned().indexOf(it.key) >= 0;
        var opts = [[isPinned ? 'Remove from Apps' : 'Add to Apps', function () { if (isPinned) unpin(it.key); else pin(it.key); }]];
        if (it.key.indexOf('a:') === 0) opts.push(['Hide from All apps', function () { hideApp(it.key); }]);
        opts.push(['Cancel', null]);
        return menu(it.title, opts, undefined, function () { showAllApps(here); });
      }
      var d = { 37: -1, 39: 1, 38: -GRID_COLS, 40: GRID_COLS }[code] || 0;
      var n = sel + d;
      if (!d || n < 0 || n >= allApps.length || (Math.abs(d) === 1 && Math.floor(n / GRID_COLS) !== Math.floor(sel / GRID_COLS))) return;
      sel = n;
      show();
    }, 'solid');
    var tiles = $('#overlay').querySelectorAll('.card');
    var grid = $('#overlay .grid');
    checkIcons($('#overlay'));
    function show() {
      each(tiles, function (t, i) { t.classList.toggle('focus', i === sel); });
      // keep the focused row in view: two rows above it stay visible
      grid.style.transform = 'translateY(' + (-Math.max(0, Math.floor(sel / GRID_COLS) - 2) * 176) + 'px)';
    }
    show();
  }

  // ---------- search (Cinemeta). OK opens the title in Nuvio. ----------
  var IME_DONE = 65376, IME_CANCEL = 65385;
  function showSearch() {
    var results = [];
    var sel = -1; // -1: the text field
    openOverlay('<div class="search"><h2>Search</h2><input id="q" type="search" autocomplete="off" placeholder="Film or series title">' +
      '<p class="hint" id="s-info">Type a title, then Done.</p><div class="gridwin"><div class="grid" id="s-grid"></div></div></div>', function (code) {
      if (isBack(code)) return closeOverlay();
      if (sel < 0) { if (code === KEY.DOWN && results.length) { sel = 0; show(); } else if (code === KEY.ENTER) input.focus(); return; }
      if (code === KEY.ENTER) {
        var r = results[sel];
        closeOverlay();
        return openNuvio(r.play.type, r.play.id);
      }
      var d = { 37: -1, 39: 1, 38: -8, 40: 8 }[code] || 0;
      var n = sel + d;
      if (code === KEY.UP && n < 0) { sel = -1; show(); return input.focus(); }
      if (!d || n < 0 || n >= results.length || (Math.abs(d) === 1 && Math.floor(n / 8) !== Math.floor(sel / 8))) return;
      sel = n;
      show();
    }, 'solid');
    var input = $('#q');
    function show() {
      each($('#s-grid').children, function (c, i) { c.classList.toggle('focus', i === sel); });
      var r = results[sel];
      $('#s-info').textContent = r ? r.title + (r.meta ? '  ·  ' + r.meta : '') : 'Type a title, then Done.';
      $('#s-grid').style.transform = 'translateY(' + (-Math.max(0, Math.floor(Math.max(sel, 0) / 8) - 1) * 300) + 'px)';
    }
    function run() {
      var q = input.value.trim();
      input.blur();
      if (!q) return;
      $('#s-info').textContent = 'Searching…';
      Promise.all(['movie', 'series'].map(function (type) {
        return getJSON(CINEMETA + '/catalog/' + type + '/top/search=' + encodeURIComponent(q) + '.json').then(function (r) { return r.metas || []; }).catch(function () { return []; });
      })).then(function (lists) {
        results = lists[0].slice(0, 16).concat(lists[1].slice(0, 16)).map(function (m) {
          return { title: m.name, image: m.poster, play: { type: m.type, id: m.id }, meta: [m.type === 'series' ? 'Series' : 'Film', m.releaseInfo, m.imdbRating ? '★ ' + m.imdbRating : ''].filter(Boolean).join('  ·  ') };
        });
        $('#s-grid').innerHTML = results.map(function (r, i) { return cardHTML('poster', r, i); }).join('');
        sel = results.length ? 0 : -1;
        if (!results.length) $('#s-info').textContent = 'Nothing found for “' + q + '”.';
        show();
      });
    }
    input.addEventListener('keydown', function (e) {
      if (e.keyCode === KEY.ENTER || e.keyCode === IME_DONE) { e.preventDefault(); run(); }
      else if (e.keyCode === IME_CANCEL || e.keyCode === KEY.BACK) { input.blur(); }
      else if (e.keyCode === KEY.DOWN) { input.blur(); if (results.length) { sel = 0; show(); } }
    });
    setTimeout(function () { input.focus(); }, 50);
    if (DEMO && params.get('q')) { input.value = params.get('q'); run(); }
  }

  // ---------- Trakt account (Nuvio keeps its history there) ----------
  // Client ID of the "TV Home" app at developer.trakt.tv/apps. It is public by design (sent with every
  // request); Trakt's newer apps have no client secret, and its device login needs only this ID.
  var TRAKT = 'https://api.trakt.tv/';
  var TRAKT_ID = 'UEnOskfhHDtPmkoMu78Znf8HYURSLZmTjT8v7gnEM6I';
  var auth = store.get('trakt', null); // { access, refresh, expires }

  function trakt(path, body) {
    var h = { 'Content-Type': 'application/json', 'trakt-api-version': '2', 'trakt-api-key': TRAKT_ID };
    if (auth && path.indexOf('oauth/') !== 0) h.Authorization = 'Bearer ' + auth.access;
    return fetch(TRAKT + path, body ? { method: 'POST', headers: h, body: JSON.stringify(body) } : { headers: h }).then(function (r) {
      if (!r.ok) { var e = new Error(path + ' ' + r.status); e.status = r.status; throw e; }
      return r.status === 204 ? null : r.json();
    });
  }
  function saveToken(t) {
    auth = { access: t.access_token, refresh: t.refresh_token, expires: (t.created_at + t.expires_in) * 1000 };
    store.set('trakt', auth);
  }
  function freshToken() {
    if (Date.now() < auth.expires - 3600000) return Promise.resolve();
    return trakt('oauth/token', { refresh_token: auth.refresh, client_id: TRAKT_ID,
      redirect_uri: 'urn:ietf:wg:oauth:2.0:oob', grant_type: 'refresh_token' }).then(saveToken);
  }

  // Trakt's paused titles and watched shows, in the shape the rows below were written for (Stremio's
  // library items): state.video_id = 'imdb:season:episode', times in ms.
  function traktLibrary() {
    return freshToken().then(function () {
      // Watched shows no longer list their episodes, so each show's last episode comes from the recent history.
      return Promise.all([trakt('sync/playback?extended=full'), trakt('sync/history/episodes?limit=200')]);
    }).then(function (r) {
      var byId = {};
      r[1].forEach(function (h) {
        var id = h.show.ids.imdb, e = h.episode;
        if (!id || !e.season) return; // specials
        var cur = byId[id] && byId[id].state, at = h.watched_at;
        // plays imported together share a time: the later episode wins
        if (cur && (cur.lastWatched > at || (cur.lastWatched === at && cur.order >= e.season * 1000 + e.number))) return;
        byId[id] = { _id: id, name: h.show.title, type: 'series', state: { video_id: id + ':' + e.season + ':' + e.number, lastWatched: at, order: e.season * 1000 + e.number } };
      });
      r[0].forEach(function (p) {
        var movie = p.type === 'movie';
        var media = movie ? p.movie : p.show;
        var id = media && media.ids.imdb;
        if (!id) return;
        var st = { lastWatched: p.paused_at, progress: p.progress / 100, duration: ((movie ? p.movie.runtime : p.episode.runtime) || 0) * 60000 };
        st.timeOffset = st.duration * st.progress;
        if (!movie) {
          var cur = byId[id];
          if (cur && cur.state.lastWatched > p.paused_at) return; // a later episode was watched since
          st.video_id = id + ':' + p.episode.season + ':' + p.episode.number;
        }
        byId[id] = { _id: id, name: media.title, type: movie ? 'movie' : 'series', state: st };
      });
      return Object.keys(byId).map(function (k) { return byId[k]; });
    });
  }

  function libraryItem(it) {
    var st = it.state || {};
    var parts = (st.video_id || '').split(':');
    var season = st.season || +parts[1], episode = st.episode || +parts[2];
    var left = st.duration ? Math.max(1, Math.round((st.duration - st.timeOffset) / 60000)) : 0;
    var sub = it.type === 'series' && season ? 'S' + season + ' · E' + episode : left ? left + ' min left' : '';
    return {
      title: it.name, sub: sub, meta: sub, image: THUMB(it._id), backdrop: IMG('background', it._id),
      progress: st.progress != null ? st.progress : st.duration ? Math.min(1, st.timeOffset / st.duration) : 0, action: play(it.type, it._id),
    };
  }

  var DEMO_LIBRARY = [
    { _id: 'tt0903747', name: 'Breaking Bad', type: 'series', state: { video_id: 'tt0903747:3:7', timeOffset: 1250000, duration: 2820000, lastWatched: '2026-12-01' } },
    { _id: 'tt1375666', name: 'Inception', type: 'movie', state: { timeOffset: 5400000, duration: 8880000 } },
    { _id: 'tt2861424', name: 'Rick and Morty', type: 'series', state: { video_id: 'tt2861424:5:2', timeOffset: 400000, duration: 1320000, lastWatched: '2026-11-20' } },
    { _id: 'tt0816692', name: 'Interstellar', type: 'movie', state: { timeOffset: 2100000, duration: 10140000 } },
    { _id: 'tt0944947', name: 'Game of Thrones', type: 'series', state: { video_id: 'tt0944947:2:4', timeOffset: 900000, duration: 3300000 } },
  ];

  var libraryCounted = false;
  function loadLibrary() {
    var count = function () { if (!libraryCounted) { libraryCounted = true; settled(); } };
    if (DEMO) {
      ROW.continue.items = DEMO_LIBRARY.map(libraryItem);
      ROW.new.items = [
        { title: 'The Bear', sub: 'S4 · E1 · 2 days ago', meta: 'S4 · E1 · Out 2 days ago', desc: 'A new season begins.', badge: 'New', image: THUMB('tt14452776'), backdrop: IMG('background', 'tt14452776'), action: play() },
        { title: 'Severance', sub: '3 new episodes · yesterday', meta: 'S2 · E7 is next', badge: 'New', image: THUMB('tt11280740'), backdrop: IMG('background', 'tt11280740'), action: play() },
      ];
      ROW.soon.items = [
        { title: 'Slow Horses', sub: 'S5 · E3 · Tomorrow', meta: 'S5 · E3 · out tomorrow', badge: 'Tomorrow', image: THUMB('tt5875444'), backdrop: IMG('background', 'tt5875444'), action: play() },
        { title: 'The Last of Us', sub: 'S2 · E6 · Sunday', meta: 'S2 · E6 · out sunday', badge: 'Sunday', image: THUMB('tt3581920'), backdrop: IMG('background', 'tt3581920'), action: play() },
      ];
      count();
      return render();
    }
    if (!auth) {
      ROW.continue.items = [{ title: 'Connect Trakt', sub: 'Show what you watch in Nuvio here', accent: true, action: showLogin }];
      count();
      return render();
    }
    traktLibrary().then(function (lib) {
      var items = lib.slice().sort(function (a, b) { return Date.parse(b.state.lastWatched) - Date.parse(a.state.lastWatched); });
      ROW.continue.items = items.slice(0, 15).map(libraryItem);
      if (!ROW.continue.items.length) ROW.continue.items = [{ title: 'Nothing in progress', sub: 'Start something in Nuvio', action: play() }];
      render();
      count();
      loadNewEpisodes(lib);
    }).catch(function (e) {
      if (e.status === 401 || e.status === 400) { auth = null; store.set('trakt', null); return loadLibrary(); } // signed out or refresh refused
      count();
      toast('Could not load your Trakt history.');
    });
  }

  // ---------- new episodes of series in the library ----------
  var metaCache = {};
  function seriesMeta(id) {
    var c = metaCache[id];
    if (c && Date.now() - c.at < 6 * 3600000) return Promise.resolve(c.meta);
    return getJSON(CINEMETA + '/meta/series/' + id + '.json').then(function (r) {
      metaCache[id] = { at: Date.now(), meta: r.meta };
      return r.meta;
    });
  }
  function ago(t) {
    var days = Math.floor((Date.now() - t) / 86400000);
    return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days + ' days ago';
  }
  // Episodes that came out after you last watched the series and come after the one you watched.
  function newFor(it, meta) {
    var st = it.state || {};
    var parts = (st.video_id || '').split(':');
    var ls = +parts[1] || 0, le = +parts[2] || 0;
    var since = Date.parse(st.lastWatched);
    var now = Date.now();
    var eps = ((meta && meta.videos) || []).filter(function (v) {
      var t = Date.parse(v.released);
      return v.season > 0 && t <= now && t > since && (v.season > ls || (v.season === ls && v.episode > le));
    });
    if (!eps.length) return null;
    eps.sort(function (a, b) { return a.season - b.season || a.episode - b.episode; });
    var first = eps[0];
    var latest = Math.max.apply(null, eps.map(function (v) { return Date.parse(v.released); }));
    var code = 'S' + first.season + ' · E' + first.episode;
    return {
      title: it.name, released: latest, badge: 'New', action: play('series', it._id),
      sub: eps.length === 1 ? code + ' · ' + ago(latest) : eps.length + ' new episodes · ' + ago(latest),
      meta: code + (first.name || first.title ? ' · ' + (first.name || first.title) : '') + (eps.length > 1 ? ' · then ' + (eps.length - 1) + ' more' : ''),
      desc: first.overview || first.description || '',
      image: first.thumbnail || THUMB(it._id), backdrop: IMG('background', it._id),
    };
  }
  // The next episode of a series that comes out in the next 7 days.
  var DAY = 86400000;
  function soonFor(it, meta) {
    var now = Date.now();
    var next = ((meta && meta.videos) || []).filter(function (v) {
      var t = Date.parse(v.released);
      return v.season > 0 && t > now && t <= now + 7 * DAY;
    }).sort(function (a, b) { return Date.parse(a.released) - Date.parse(b.released); })[0];
    if (!next) return null;
    var t = Date.parse(next.released);
    var when = new Date(t);
    var days = Math.round((new Date(when.getFullYear(), when.getMonth(), when.getDate()) - new Date(new Date().setHours(0, 0, 0, 0))) / DAY);
    var day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : when.toLocaleDateString('en-GB', { weekday: 'long' });
    var code = 'S' + next.season + ' · E' + next.episode;
    return {
      title: it.name, released: t, badge: day, action: play('series', it._id),
      sub: code + ' · ' + day, meta: code + (next.name || next.title ? ' · ' + (next.name || next.title) : '') + ' · out ' + day.toLowerCase(),
      desc: next.overview || next.description || '', image: THUMB(it._id), backdrop: IMG('background', it._id),
    };
  }
  function loadNewEpisodes(lib) {
    var series = lib.filter(function (it) { return it.type === 'series' && !it.removed && it.state && it.state.lastWatched; });
    series.sort(function (a, b) { return Date.parse(b.state.lastWatched) - Date.parse(a.state.lastWatched); });
    Promise.all(series.slice(0, 20).map(function (it) {
      return seriesMeta(it._id).then(function (meta) {
        var fresh = newFor(it, meta);
        return { fresh: fresh, soon: soonFor(it, meta) };
      }).catch(function () { return null; });
    })).then(function (list) {
      ROW.new.items = list.filter(function (x) { return x && x.fresh; }).map(function (x) { return x.fresh; }).sort(function (a, b) { return b.released - a.released; });
      ROW.soon.items = list.filter(function (x) { return x && x.soon; }).map(function (x) { return x.soon; })
        .sort(function (a, b) { return a.released - b.released; });
      render();
    });
  }

  var pollTimer;
  function showLogin() {
    var o = function (body) {
      openOverlay('<div class="panel"><h2>Connect Trakt</h2>' + body + '</div>', function (code) { if (isBack(code)) { clearInterval(pollTimer); closeOverlay(); } });
    };
    o('<p>Getting a code…</p>');
    trakt('oauth/device/code', { client_id: TRAKT_ID }).then(function (res) {
      o('<p>On your phone, open <b>' + esc(res.verification_url.replace(/^https?:\/\//, '')) + '</b>, log in and enter this code:</p><div class="code">' +
        esc(res.user_code) + '</div><p class="soft">Press Back to cancel.</p>');
      var until = Date.now() + res.expires_in * 1000;
      clearInterval(pollTimer);
      pollTimer = setInterval(function () {
        if (Date.now() > until) { clearInterval(pollTimer); closeOverlay(); return; }
        trakt('oauth/device/token', { code: res.device_code, client_id: TRAKT_ID }).then(function (t) {
          clearInterval(pollTimer);
          saveToken(t);
          closeOverlay();
          toast('Trakt connected.');
          loadLibrary();
        }).catch(function () { /* not confirmed yet */ });
      }, (res.interval || 5) * 1000);
    }).catch(function () {
      o('<p>Could not reach Trakt. Check the internet connection and try again.</p>');
    });
  }

  // ---------- popular titles ----------
  function loadCatalog(type, row) {
    getJSON(CINEMETA + '/catalog/' + type + '/top.json').then(function (res) {
      row.items = (res.metas || []).slice(0, 20).map(function (m) {
        var meta = [m.releaseInfo, m.imdbRating ? '★ ' + m.imdbRating : '', (m.genres || m.genre || []).slice(0, 2).join(', ')].filter(Boolean).join('  ·  ');
        return { title: m.name, meta: meta, desc: m.description, image: m.poster, backdrop: m.background || IMG('background', m.id), action: play(type, m.id) };
      });
      render();
      settled();
    }).catch(function () { settled(); /* row stays hidden when offline */ });
  }

  // ---------- start ----------
  tick();
  setInterval(tick, 10000);
  loadWeather();
  setInterval(loadWeather, 1800000);
  connectTizenBrew();
  loadLibrary();
  // Coming back to Home: refresh what is in progress.
  // Home keeps running behind other apps: no idle slideshow back there, it would take memory and network from them.
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      clearTimeout(idleTimer);
      clearInterval(slideTimer);
      return;
    }
    wake();
    if (!DEMO) loadLibrary();
  });
  loadCatalog('movie', ROW.movies);
  loadCatalog('series', ROW.series);
  wake();
  // screenshot harness: ?demo&row=N focuses a row once the async rows exist; &all opens All apps
  if (DEMO && params.get('row')) setTimeout(function () { focus.row = +params.get('row'); applyFocus(); }, 2500);
  if (DEMO && params.has('all')) setTimeout(showAllApps, 2500);
  if (DEMO && params.get('idlemode')) store.set('idlemode', params.get('idlemode'));
  if (DEMO && params.has('settings')) setTimeout(showSettings, 2500);
  if (DEMO && params.has('search')) setTimeout(showSearch, 2500);
  if (DEMO && params.has('place')) setTimeout(showPlace, 2500);
  if (DEMO && params.has('up')) setTimeout(function () { press(KEY.UP, false); }, 2600);
  if (DEMO && params.has('menu')) setTimeout(function () { focus.row = 2; applyFocus(); appMenu(current()); }, 2500);
}());
