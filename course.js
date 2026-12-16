/* ==========================================================
   Signr course content
   ----------------------------------------------------------
   This is the ONLY file you need to edit to change the course.
   - Each lesson has an id (l01, l02 ...). Keep the ids in order.
   - If you add or remove a lesson, also update the "lessons"
     list at the bottom of supabase-schema.sql (see SETUP.md).
   - "slug" is the word used to build the dictionary links.
   ========================================================== */

(function () {
  var CHART = 'https://www.british-sign.co.uk/fingerspelling-alphabet-charts/';

  function letters(from, to) {
    var out = [];
    for (var c = from.charCodeAt(0); c <= to.charCodeAt(0); c++) {
      out.push({ word: String.fromCharCode(c), letter: true });
    }
    return out;
  }

  window.SIGNR_COURSE = {
    units: [
      { id: 'u1', title: 'First words' },
      { id: 'u2', title: 'Questions and fingerspelling' },
      { id: 'u3', title: 'Everyday life' },
      { id: 'u4', title: 'People and conversation' }
    ],

    lessons: [
      /* ---------------- Unit 1 ---------------- */
      {
        id: 'l01', unit: 'u1', title: 'Hello and goodbye',
        blurb: 'Five polite signs you will use in almost every conversation.',
        signs: [
          { word: 'Hello', slug: 'hello', use: 'Use it to greet someone. Smile and make eye contact first.' },
          { word: 'Goodbye', slug: 'goodbye', use: 'Use it when you leave, or end a call.' },
          { word: 'Thank you', slug: 'thanks', use: 'Use it whenever someone helps you.' },
          { word: 'Please', slug: 'please', use: 'Use it when you ask for something.' },
          { word: 'Sorry', slug: 'sorry', use: 'Use it to apologise, or to get past someone.' }
        ],
        together: 'Meet up or video call. Take turns: one of you signs a word, the other signs a polite reply. Go through all five, twice.',
        quiz: [
          { q: 'Is BSL just English with hand movements?',
            a: 'No. It is a language with its own grammar and word order',
            w: ['Yes. Each sign is one English word, in English order', 'Yes. It is a code for spelling out English'],
            why: 'BSL is a full language, separate from English.' },
          { q: 'Besides your hands, what else carries meaning in BSL?',
            a: 'Facial expression, mouth patterns and body movement',
            w: ['Nothing. Only the hands matter', 'Only the sounds you make'],
            why: 'Your face and body are part of the grammar, not decoration.' },
          { q: 'How do you politely get a Deaf person\'s attention?',
            a: 'Wave in their line of sight, or gently tap their shoulder',
            w: ['Shout their name', 'Stand behind them and speak louder'],
            why: 'Visual or gentle touch signals work. Shouting does not.' }
        ]
      },
      {
        id: 'l02', unit: 'u1', title: 'Yes, no and getting by',
        blurb: 'Answer simply, say how things are, and ask for help.',
        signs: [
          { word: 'Yes', slug: 'yes', use: 'Answer a question positively.' },
          { word: 'No', slug: 'no', use: 'Answer a question negatively.' },
          { word: 'Good', slug: 'good', use: 'Say something is good or fine.' },
          { word: 'Bad', slug: 'bad', use: 'Say something is bad.' },
          { word: 'Help', slug: 'help', use: 'Ask for help, or offer it.' },
          { word: 'Understand', slug: 'understand', use: 'Say you have got it.' }
        ],
        together: 'Take turns making a statement about your day, the weather or your breakfast using "good" or "bad". Your partner replies "yes" or "no".',
        quiz: [
          { q: 'Someone signs too fast for you to follow. What is the best move?',
            a: 'Ask them to sign it again, more slowly',
            w: ['Nod and pretend you understood', 'Look away until they stop'],
            why: 'Asking is always better than pretending.' },
          { q: 'Where should you look when someone is signing to you?',
            a: 'At their face. You will still see their hands',
            w: ['Only at their hands', 'At the floor'],
            why: 'Eye contact shows you are following, and the face carries grammar.' },
          { q: 'Your friend\'s local sign for a word differs from the dictionary. What now?',
            a: 'Treat both as valid and ask about the local sign',
            w: ['Decide the dictionary is always right', 'Decide your friend is wrong'],
            why: 'BSL has regional variation. Both signs can be correct.' }
        ]
      },

      /* ---------------- Unit 2 ---------------- */
      {
        id: 'l03', unit: 'u2', title: 'Asking questions',
        blurb: 'Five question signs, and how your face turns a sign into a question.',
        signs: [
          { word: 'Name', slug: 'name', use: 'Ask or say someone\'s name.' },
          { word: 'What', slug: 'what', use: 'Ask about a thing.' },
          { word: 'Where', slug: 'where', use: 'Ask about a place.' },
          { word: 'Who', slug: 'who', use: 'Ask about a person.' },
          { word: 'Why', slug: 'why', use: 'Ask for a reason.' }
        ],
        together: 'Point at objects around you and sign "what?" or "where?". Your partner answers with whatever they can. Then swap.',
        quiz: [
          { q: 'How are questions mostly marked in BSL?',
            a: 'With facial expression and head movement alongside the sign',
            w: ['By raising your voice', 'With a special written mark'],
            why: 'Your face and head show that you are asking, not telling.' },
          { q: 'How do Deaf people usually get a name sign?',
            a: 'It is given to them by other Deaf people',
            w: ['They invent their own at birth', 'It is always their initials'],
            why: 'Name signs are traditionally given by the Deaf community.' },
          { q: 'A friend asks your name in BSL, and you have no name sign yet. What do you do?',
            a: 'Fingerspell your name',
            w: ['Mime something that sounds like it', 'Say nothing'],
            why: 'That is exactly what fingerspelling is for. Next up!' }
        ]
      },
      {
        id: 'l04', unit: 'u2', title: 'Fingerspelling, A to M',
        blurb: 'BSL spells words with two hands. Learn the first half of the alphabet.',
        chart: CHART,
        signs: letters('A', 'M'),
        together: 'Fingerspell your own first name to each other, slowly, three times. Then try the name of your town.',
        quiz: [
          { q: 'How many hands does the BSL fingerspelling alphabet use?',
            a: 'Two',
            w: ['One', 'It changes with every letter, but never two'],
            why: 'BSL uses a two-handed alphabet.' },
          { q: 'Which well-known sign language uses a one-handed alphabet?',
            a: 'ASL (American Sign Language)',
            w: ['BSL', 'They all use the same alphabet'],
            why: 'ASL is one-handed. BSL is two-handed. They are different languages.' },
          { q: 'Fingerspelling is mostly used for…',
            a: 'Names, places and words with no established sign',
            w: ['Every word in a sentence', 'Only when talking to children'],
            why: 'Fingerspelling fills gaps. It is not the whole language.' }
        ]
      },
      {
        id: 'l05', unit: 'u2', title: 'Fingerspelling, N to Z',
        blurb: 'Finish the alphabet, then spell real words.',
        chart: CHART,
        signs: letters('N', 'Z'),
        together: 'Spell a short word for each other, such as a pet, a food or a street. Your partner has to guess it.',
        quiz: [
          { q: 'What is the best habit when reading fingerspelling?',
            a: 'Watch the whole word flow instead of chasing every letter',
            w: ['Stare at one hand only', 'Look away and guess'],
            why: 'You recognise the shape of the word, not just each letter.' },
          { q: 'You are left-handed. Which chart should you use?',
            a: 'The left-handed version, so it matches your dominant hand',
            w: ['Right-handed only, and never switch', 'Left-handed people cannot fingerspell'],
            why: 'Left-handed charts exist. Your dominant hand does the main shape.' },
          { q: 'How should you fingerspell a name?',
            a: 'Smoothly and at an even pace, in the space in front of your body',
            w: ['As fast as you possibly can', 'One letter at a time with long pauses'],
            why: 'Even pace in clear view is easiest to read.' }
        ]
      },

      /* ---------------- Unit 3 ---------------- */
      {
        id: 'l06', unit: 'u3', title: 'Feelings',
        blurb: 'Say how you are. Your face does half the work.',
        signs: [
          { word: 'Happy', slug: 'happy', use: 'Show you feel good.' },
          { word: 'Sad', slug: 'sad', use: 'Show you feel low.' },
          { word: 'Tired', slug: 'tired', use: 'Show you need rest.' },
          { word: 'Angry', slug: 'angry', use: 'Show you are cross.' },
          { word: 'Hungry', slug: 'hungry', use: 'Show you want food.' }
        ],
        together: 'Sign how you feel right now. Then each pick a feeling and act it out with your whole face. Your partner signs which one it is.',
        quiz: [
          { q: 'Why does your face matter when you sign a feeling?',
            a: 'Your expression is part of the sign and shows how strongly you feel',
            w: ['It does not matter at all', 'It is only for decoration'],
            why: 'The same hand movement with a different face can change the meaning.' },
          { q: 'In a signed conversation, eye contact is…',
            a: 'Normal and expected. It shows you are following',
            w: ['Rude', 'Only for formal occasions'],
            why: 'Looking at the signer is how you listen.' },
          { q: 'True or false: "happy" looks exactly the same everywhere in the UK.',
            a: 'False. Regional variation is common',
            w: ['True. BSL is identical everywhere'],
            why: 'Signs can differ between regions, just like accents.' }
        ]
      },
      {
        id: 'l07', unit: 'u3', title: 'Food and drink',
        blurb: 'Offer a brew. Ask if someone is hungry.',
        signs: [
          { word: 'Eat', slug: 'eat', use: 'Talk about eating or food.' },
          { word: 'Drink', slug: 'drink', use: 'Talk about drinking.' },
          { word: 'Tea', slug: 'tea', use: 'Offer or ask for a cuppa.' },
          { word: 'Water', slug: 'water', use: 'Ask for or offer water.' },
          { word: 'Milk', slug: 'milk', use: 'Talk about milk.' }
        ],
        together: 'Have a brew together, in person or on a call. Offer each other drinks and snacks in sign, and answer yes or no.',
        quiz: [
          { q: 'The British Sign Language Act 2022 recognised BSL as…',
            a: 'A language of England, Scotland and Wales',
            w: ['A dialect of English', 'A school subject only'],
            why: 'It was a big step for the Deaf community in Great Britain.' },
          { q: 'Sharing a table, where should you sit to sign comfortably?',
            a: 'Facing each other, in good light',
            w: ['Back to back', 'In a dark corner'],
            why: 'You both need to see hands and faces clearly.' },
          { q: 'Which hand leads when you sign?',
            a: 'Your dominant hand. Left-handed signers mirror what they see',
            w: ['Always the right hand', 'Always the left hand'],
            why: 'Left-handed signing is the mirror image of right-handed signing.' }
        ]
      },

      /* ---------------- Unit 4 ---------------- */
      {
        id: 'l08', unit: 'u4', title: 'Family and friends',
        blurb: 'Talk about the people in your life.',
        signs: [
          { word: 'Mum', slug: 'mum', use: 'Talk about your mum.' },
          { word: 'Dad', slug: 'dad', use: 'Talk about your dad.' },
          { word: 'Brother', slug: 'brother', use: 'Talk about a brother.' },
          { word: 'Sister', slug: 'sister', use: 'Talk about a sister.' },
          { word: 'Friend', slug: 'friend', use: 'Talk about a friend.' }
        ],
        together: 'Tell each other about your family using these signs. Who has a brother? Who has a sister? Answer with yes or no.',
        quiz: [
          { q: 'What does Deaf with a capital D usually mean?',
            a: 'Someone who is part of the Deaf community and uses sign language as part of their identity',
            w: ['Someone who has just lost their hearing', 'Someone who cannot speak'],
            why: 'Capital D is about culture and community, not only hearing.' },
          { q: 'Which is the better way to describe a Deaf person?',
            a: 'Deaf, or a Deaf person',
            w: ['Deaf and dumb', 'Silent'],
            why: '"Deaf and dumb" is outdated and offensive.' },
          { q: 'Are BSL and ASL the same language?',
            a: 'No. They are different languages',
            w: ['Yes', 'BSL is ASL with a British accent'],
            why: 'They developed separately and are not mutually understandable.' }
        ]
      },
      {
        id: 'l09', unit: 'u4', title: 'Your first conversation',
        blurb: 'Put it all together in a real, short chat.',
        signs: [
          { word: 'Hello', slug: 'hello', use: 'Open the chat.' },
          { word: 'Name', slug: 'name', use: 'Ask and share names.' },
          { word: 'How', slug: 'how', use: 'Ask how something is.' },
          { word: 'You', slug: 'you', use: 'Point to the person you mean.' },
          { word: 'Fine', slug: 'fine', use: 'Say you are well.' },
          { word: 'Thank you', slug: 'thanks', use: 'Close the chat politely.' },
          { word: 'Goodbye', slug: 'goodbye', use: 'End the chat.' }
        ],
        together: 'Hold a two-minute chat using only what you have learned: greet each other, fingerspell your names, ask how the other is, answer, say thank you, say goodbye. Then do it again with the roles swapped.',
        quiz: [
          { q: 'What set-up works best for a signed conversation?',
            a: 'Good light, facing each other, a plain background behind the signer',
            w: ['A dim room with a busy background', 'Standing side by side, looking ahead'],
            why: 'Clear view of hands and face is everything.' },
          { q: 'In a group video call, what helps most?',
            a: 'One person signs at a time, with hands and face in view',
            w: ['Everyone signs at once', 'Everyone turns their camera off'],
            why: 'Taking turns keeps the conversation readable.' },
          { q: 'What is a great next step after this course?',
            a: 'Find a local BSL class, ideally Deaf-led, and keep practising together',
            w: ['Stop. You are fluent now', 'Only learn from a dictionary'],
            why: 'A real tutor and the Deaf community will teach you what an app cannot.' }
        ]
      }
    ]
  };
})();
