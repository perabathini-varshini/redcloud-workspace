/**
 * AKATSUKI — The Shinobi Dashboard
 * Curated quotation library from Naruto & Naruto Shippuden.
 * Compatible with both browser window and Manifest V3 Service Worker (importScripts).
 */

(function attachAkatsukiQuotes(root) {
  'use strict';

  const AKATSUKI_QUOTES = Object.freeze([
    // Naruto Uzumaki
    {
      id: 'q01',
      text: 'I never go back on my word. That is my nindo, my ninja way.',
      author: 'Naruto Uzumaki',
      series: 'Naruto'
    },
    {
      id: 'q02',
      text: 'Hard work is worthless for those who do not believe in themselves.',
      author: 'Naruto Uzumaki',
      series: 'Naruto'
    },
    {
      id: 'q03',
      text: 'If you do not like your destiny, do not accept it. Have the courage to change it.',
      author: 'Naruto Uzumaki',
      series: 'Naruto'
    },
    {
      id: 'q04',
      text: 'When people are protecting something truly special to them, they can become truly strong.',
      author: 'Naruto Uzumaki',
      series: 'Naruto'
    },
    {
      id: 'q05',
      text: 'Failing does not give you a reason to give up, as long as you believe.',
      author: 'Naruto Uzumaki',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q06',
      text: 'The pain of being alone is completely out of this world, is it not?',
      author: 'Naruto Uzumaki',
      series: 'Naruto Shippuden'
    },

    // Itachi Uchiha
    {
      id: 'q07',
      text: 'People live their lives bound by what they accept as correct and true.',
      author: 'Itachi Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q08',
      text: 'Knowledge and awareness are vague, and perhaps better called illusions.',
      author: 'Itachi Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q09',
      text: 'It is not the face that makes someone a monster, it is the choices they make.',
      author: 'Itachi Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q10',
      text: 'Those who forgive themselves and accept their true nature are the strong ones.',
      author: 'Itachi Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q11',
      text: 'You do not become Hokage to be acknowledged. The one acknowledged becomes Hokage.',
      author: 'Itachi Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q12',
      text: 'Every jutsu has a weakness, and my existence is no exception.',
      author: 'Itachi Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q13',
      text: 'No matter how strong you become, never try to shoulder everything alone.',
      author: 'Itachi Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q14',
      text: 'Growth occurs when one goes beyond their limits. Realizing that is part of training.',
      author: 'Itachi Uchiha',
      series: 'Naruto Shippuden'
    },

    // Kakashi Hatake
    {
      id: 'q15',
      text: 'Those who break the rules are scum, yet those who abandon friends are worse.',
      author: 'Kakashi Hatake',
      series: 'Naruto'
    },
    {
      id: 'q16',
      text: 'To know what is right and choose to ignore it is the act of a coward.',
      author: 'Kakashi Hatake',
      series: 'Naruto'
    },
    {
      id: 'q17',
      text: 'The hole in one’s heart gets filled by others around you.',
      author: 'Kakashi Hatake',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q18',
      text: 'The next generation will always surpass the previous one. It is a never-ending cycle.',
      author: 'Kakashi Hatake',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q19',
      text: 'A shinobi must see underneath the underneath.',
      author: 'Kakashi Hatake',
      series: 'Naruto'
    },

    // Jiraiya
    {
      id: 'q20',
      text: 'A place where someone still thinks about you is a place you can call home.',
      author: 'Jiraiya',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q21',
      text: 'Rejection makes a man stronger, and you cannot laugh it off without experiencing it.',
      author: 'Jiraiya',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q22',
      text: 'When people get hurt, they learn to hate. When they hurt others, they become hated.',
      author: 'Jiraiya',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q23',
      text: 'Knowing what it feels like to be in pain is why we try to be kind.',
      author: 'Jiraiya',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q24',
      text: 'The true measure of a shinobi is not how he lives, but how he dies.',
      author: 'Jiraiya',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q25',
      text: 'Never give up—that was the true choice I was meant to make.',
      author: 'Jiraiya',
      series: 'Naruto Shippuden'
    },

    // Pain / Nagato
    {
      id: 'q26',
      text: 'Sometimes you must hurt in order to know, fall in order to grow.',
      author: 'Pain',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q27',
      text: 'If you do not share someone’s pain, you can never truly understand them.',
      author: 'Nagato',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q28',
      text: 'Love breeds sacrifice, which in turn breeds hatred. Then you can know pain.',
      author: 'Pain',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q29',
      text: 'We are but men, drawn to act in the name of revenge we deem to be justice.',
      author: 'Pain',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q30',
      text: 'Peace cannot be achieved without understanding the weight of human suffering.',
      author: 'Nagato',
      series: 'Naruto Shippuden'
    },

    // Madara Uchiha
    {
      id: 'q31',
      text: 'Wake up to reality. Nothing ever goes as planned in this accursed world.',
      author: 'Madara Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q32',
      text: 'Wherever there is light in this world, there will always be shadows to be found.',
      author: 'Madara Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q33',
      text: 'When a man learns to love, he must bear the risk of hatred.',
      author: 'Madara Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q34',
      text: 'Power is not will; it is the phenomenon of physically making things happen.',
      author: 'Madara Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q35',
      text: 'The selfish intent of wanting to preserve peace initiates wars.',
      author: 'Madara Uchiha',
      series: 'Naruto Shippuden'
    },

    // Obito Uchiha
    {
      id: 'q36',
      text: 'No one cared who I was until I put on a mask.',
      author: 'Obito Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q37',
      text: 'The moment people come to know love, they run the risk of carrying hate.',
      author: 'Obito Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q38',
      text: 'I am going to treasure my comrades, no matter what the rules say.',
      author: 'Obito Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q39',
      text: 'Even if we are apart, our bonds are never truly severed.',
      author: 'Obito Uchiha',
      series: 'Naruto Shippuden'
    },

    // Sasuke Uchiha
    {
      id: 'q40',
      text: 'Having too many bonds causes one to lose focus, weakening their strongest wish.',
      author: 'Sasuke Uchiha',
      series: 'Naruto'
    },
    {
      id: 'q41',
      text: 'I have long since closed my eyes. My only goal is in the darkness.',
      author: 'Sasuke Uchiha',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q42',
      text: 'What I have is not a dream, because I will make it a reality.',
      author: 'Sasuke Uchiha',
      series: 'Naruto'
    },
    {
      id: 'q43',
      text: 'A shinobi is one who endures to achieve their purpose.',
      author: 'Sasuke Uchiha',
      series: 'Naruto Shippuden'
    },

    // Shikamaru Nara
    {
      id: 'q44',
      text: 'Laziness is the mother of all bad habits, yet she deserves a little respect.',
      author: 'Shikamaru Nara',
      series: 'Naruto'
    },
    {
      id: 'q45',
      text: 'It is stupid to talk about things you are not. Be yourself and you will be fine.',
      author: 'Shikamaru Nara',
      series: 'Naruto'
    },
    {
      id: 'q46',
      text: 'Someday, I just want to marry a regular girl and watch the clouds go by.',
      author: 'Shikamaru Nara',
      series: 'Naruto'
    },
    {
      id: 'q47',
      text: 'Running away will not change anything. You have to face what stands before you.',
      author: 'Shikamaru Nara',
      series: 'Naruto Shippuden'
    },

    // Gaara
    {
      id: 'q48',
      text: 'We have walked through the darkness of this world. That is why we see even a sliver of light.',
      author: 'Gaara',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q49',
      text: 'Just because someone is important to you does not mean they are good.',
      author: 'Gaara',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q50',
      text: 'One day I want to be needed by someone, not as a weapon, but as a person.',
      author: 'Gaara',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q51',
      text: 'Perhaps the companionship of an evil person is preferable to loneliness.',
      author: 'Gaara',
      series: 'Naruto Shippuden'
    },

    // Rock Lee
    {
      id: 'q52',
      text: 'A dropout will beat a genius through relentless hard work.',
      author: 'Rock Lee',
      series: 'Naruto'
    },
    {
      id: 'q53',
      text: 'I want to show I can be a splendid ninja even without ninjutsu or genjutsu.',
      author: 'Rock Lee',
      series: 'Naruto'
    },
    {
      id: 'q54',
      text: 'If you believe in your dreams, hard work will never betray you.',
      author: 'Rock Lee',
      series: 'Naruto'
    },
    {
      id: 'q55',
      text: 'The lotus of the Leaf Village blooms twice.',
      author: 'Rock Lee',
      series: 'Naruto'
    },

    // Might Guy
    {
      id: 'q56',
      text: 'It is not always possible to do what we want, yet believing in yourself comes first.',
      author: 'Might Guy',
      series: 'Naruto'
    },
    {
      id: 'q57',
      text: 'You worked hard. There is no doubt in my mind that you are a splendid shinobi.',
      author: 'Might Guy',
      series: 'Naruto'
    },
    {
      id: 'q58',
      text: 'When the fallen leaves rot, they nourish fresh green leaves for the coming spring.',
      author: 'Might Guy',
      series: 'Naruto Shippuden'
    },

    // Minato Namikaze
    {
      id: 'q59',
      text: 'Whenever people live in this shinobi system, hate will exist—yet hope endures.',
      author: 'Minato Namikaze',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q60',
      text: 'Believe in yourself, because a father always believes in his child.',
      author: 'Minato Namikaze',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q61',
      text: 'Even a single flash of resolve can illuminate the darkest battlefield.',
      author: 'Minato Namikaze',
      series: 'Naruto Shippuden'
    },

    // Hinata Hyuga
    {
      id: 'q62',
      text: 'When I watch you, I feel strong, like I can do anything—even I am worth something.',
      author: 'Hinata Hyuga',
      series: 'Naruto'
    },
    {
      id: 'q63',
      text: 'You make mistakes, yet because of them you have the strength to stand up.',
      author: 'Hinata Hyuga',
      series: 'Naruto'
    },
    {
      id: 'q64',
      text: 'I will never go back on my word either, because that is my ninja way too.',
      author: 'Hinata Hyuga',
      series: 'Naruto Shippuden'
    },

    // Tsunade
    {
      id: 'q65',
      text: 'People become stronger because they have memories they can never forget.',
      author: 'Tsunade',
      series: 'Naruto'
    },
    {
      id: 'q66',
      text: 'Grow up and become a fine Hokage—never stop betting on your own future.',
      author: 'Tsunade',
      series: 'Naruto'
    },

    // Hashirama Senju
    {
      id: 'q67',
      text: 'No matter how deep the darkness, never lose sight of the village you wish to protect.',
      author: 'Hashirama Senju',
      series: 'Naruto Shippuden'
    },
    {
      id: 'q68',
      text: 'A true shinobi endures whatever stands in the way of a lasting peace.',
      author: 'Hashirama Senju',
      series: 'Naruto Shippuden'
    }
  ]);

  root.AKATSUKI_QUOTES = AKATSUKI_QUOTES;
})(typeof self !== 'undefined' ? self : this);
