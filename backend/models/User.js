const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    phoneNumber: {
        type: String,
        required: true,
        trim: true
    },
    dateOfBirth: {
        type: Date,
        required: true
    },
    address: {
        type: String,
        required: true,
        trim: true
    },
    height: {
        type: Number,
        required: true, // Height in cm
        min: 50,
        max: 300
    },
    weight: {
        type: Number,
        required: true, // Weight in kg
        min: 20,
        max: 500
    },
    bmi: {
        type: Number,
        default: 0
    },
    bmiCategory: {
        type: String,
        enum: ['Severely Underweight', 'Underweight', 'Normal weight', 'Overweight', 'Obese Class I', 'Obese Class II', 'Obese Class III'],
        default: 'Normal weight'
    }
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

// Calculate BMI before saving
userSchema.pre('save', function (next) {
    if (this.height && this.weight) {
        const heightInM = this.height / 100; // Convert cm to meters
        const calculatedBMI = this.weight / (heightInM * heightInM);
        this.bmi = parseFloat(calculatedBMI.toFixed(1));
        
        //console.log(`BMI Calculation: height=${this.height}cm, weight=${this.weight}kg, heightInM=${heightInM}, BMI=${this.bmi}`);
        
        // Determine BMI category based on WHO standards
        if (this.bmi < 16) {
            this.bmiCategory = 'Severely Underweight';
        } else if (this.bmi >= 16 && this.bmi < 18.5) {
            this.bmiCategory = 'Underweight';
        } else if (this.bmi >= 18.5 && this.bmi < 25) {
            this.bmiCategory = 'Normal weight';
        } else if (this.bmi >= 25 && this.bmi < 30) {
            this.bmiCategory = 'Overweight';
        } else if (this.bmi >= 30 && this.bmi < 35) {
            this.bmiCategory = 'Obese Class I';
        } else if (this.bmi >= 35 && this.bmi < 40) {
            this.bmiCategory = 'Obese Class II';
        } else {
            this.bmiCategory = 'Obese Class III';
        }
        
        console.log(`BMI Category: ${this.bmiCategory}`);
    } else {
        console.log(`BMI not calculated: height=${this.height}, weight=${this.weight}`);
    }
    next();
});

// Method to manually recalculate BMI
userSchema.methods.recalculateBMI = function() {
    if (this.height && this.weight) {
        const heightInM = this.height / 100;
        const calculatedBMI = this.weight / (heightInM * heightInM);
        this.bmi = parseFloat(calculatedBMI.toFixed(1));
        
        // Determine BMI category
        if (this.bmi < 16) {
            this.bmiCategory = 'Severely Underweight';
        } else if (this.bmi >= 16 && this.bmi < 18.5) {
            this.bmiCategory = 'Underweight';
        } else if (this.bmi >= 18.5 && this.bmi < 25) {
            this.bmiCategory = 'Normal weight';
        } else if (this.bmi >= 25 && this.bmi < 30) {
            this.bmiCategory = 'Overweight';
        } else if (this.bmi >= 30 && this.bmi < 35) {
            this.bmiCategory = 'Obese Class I';
        } else if (this.bmi >= 35 && this.bmi < 40) {
            this.bmiCategory = 'Obese Class II';
        } else {
            this.bmiCategory = 'Obese Class III';
        }
        
        return this.bmi;
    }
    return 0;
};

// Method to get BMI tips
userSchema.methods.getBMITips = function() {
    const tips = {
        'Severely Underweight': [
            '🚨 Immediate medical attention recommended - BMI below 16 indicates severe malnutrition',
            '👨‍⚕️ Consult with a healthcare provider or nutritionist immediately',
            '🍽️ Focus on calorie-dense, nutrient-rich foods (nuts, seeds, avocados, dried fruits)',
            '🥛 Consider nutritional supplements under medical supervision',
            '💪 Light strength training may help build muscle mass when medically cleared',
            '⚖️ Aim for gradual weight gain of 0.5-1 kg per week'
        ],
        'Underweight': [
            '🍽️ Increase caloric intake with nutrient-dense foods',
            '🥜 Include healthy fats: nuts, seeds, olive oil, avocados',
            '🍖 Add protein-rich foods: lean meats, fish, eggs, legumes',
            '� Consider resistance training to build muscle mass',
            '🥤 Try healthy smoothies with protein powder, fruits, and nut butters',
            '👨‍⚕️ Consider consulting a nutritionist for a personalized meal plan',
            '⚖️ Target weight gain: 0.5-1 kg per week'
        ],
        'Normal weight': [
            '✅ Excellent! You\'re maintaining a healthy weight range',
            '🏃‍♂️ Continue regular physical activity: 150 minutes moderate exercise per week',
            '🥗 Maintain balanced nutrition: fruits, vegetables, whole grains, lean proteins',
            '💧 Stay hydrated: 8-10 glasses of water daily',
            '😴 Prioritize 7-9 hours of quality sleep',
            '🧘‍♂️ Manage stress through meditation, yoga, or relaxation techniques',
            '📊 Monitor weight regularly to maintain current range'
        ],
        'Overweight': [
            '� Target gradual weight loss: 0.5-1 kg per week',
            '🍽️ Create a moderate caloric deficit (300-500 calories daily)',
            '🥗 Focus on portion control and mindful eating',
            '🚶‍♂️ Increase physical activity: aim for 300 minutes moderate exercise per week',
            '🍎 Choose whole foods over processed foods',
            '💧 Drink water before meals to help control appetite',
            '📱 Consider tracking food intake and exercise',
            '😴 Ensure adequate sleep (7-9 hours) as it affects metabolism'
        ],
        'Obese Class I': [
            '👨‍⚕️ Consult healthcare provider for a comprehensive weight management plan',
            '🎯 Target 5-10% initial weight loss (clinically significant)',
            '🍽️ Create a structured meal plan with appropriate portions',
            '🏊‍♂️ Start with low-impact exercises: walking, swimming, cycling',
            '📊 Consider medically supervised weight loss programs',
            '🧠 Address emotional eating patterns with counseling if needed',
            '💊 Discuss potential medical interventions with your doctor',
            '📈 Set realistic, achievable goals: 0.5-1 kg per week'
        ],
        'Obese Class II': [
            '🚨 Medical supervision strongly recommended for weight management',
            '👨‍⚕️ Comprehensive medical evaluation including diabetes, heart disease screening',
            '💊 Discuss weight loss medications with healthcare provider',
            '🏥 Consider medically supervised very low-calorie diets',
            '🏊‍♂️ Focus on low-impact, joint-friendly exercises',
            '🧠 Psychological support may be beneficial for lifestyle changes',
            '📊 Regular monitoring of blood pressure, blood sugar, cholesterol',
            '⚖️ Target 10-15% weight loss as initial goal'
        ],
        'Obese Class III': [
            '🚨 Immediate medical intervention required - consult specialists',
            '🏥 Consider bariatric surgery evaluation with qualified surgeon',
            '👥 Multidisciplinary team approach: doctor, nutritionist, psychologist',
            '💊 Medical weight loss interventions may be necessary',
            '🚶‍♂️ Start with very gentle, supervised physical activity',
            '🩺 Regular monitoring for obesity-related complications',
            '🧠 Mental health support is crucial for long-term success',
            '📈 Focus on health improvements rather than just weight loss'
        ]
    };
    
    return tips[this.bmiCategory] || tips['Normal weight'];
};

// Method to get BMI health risks
userSchema.methods.getBMIHealthRisks = function() {
    const risks = {
        'Severely Underweight': [
            'Severe malnutrition and muscle wasting',
            'Compromised immune system',
            'Osteoporosis and bone fractures',
            'Fertility issues',
            'Increased infection risk'
        ],
        'Underweight': [
            'Weakened immune system',
            'Osteoporosis risk',
            'Fertility problems',
            'Slower wound healing',
            'Nutritional deficiencies'
        ],
        'Normal weight': [
            'Lowest risk for chronic diseases',
            'Optimal metabolic health',
            'Best longevity outcomes'
        ],
        'Overweight': [
            'Increased risk of type 2 diabetes',
            'Higher blood pressure risk',
            'Sleep apnea potential',
            'Joint stress and arthritis risk'
        ],
        'Obese Class I': [
            'Significantly increased diabetes risk',
            'Cardiovascular disease risk',
            'Sleep apnea',
            'Gallbladder disease',
            'Some cancers risk'
        ],
        'Obese Class II': [
            'High risk of diabetes and heart disease',
            'Severe sleep apnea',
            'Non-alcoholic fatty liver disease',
            'Stroke risk',
            'Depression and anxiety'
        ],
        'Obese Class III': [
            'Very high risk of life-threatening conditions',
            'Severe diabetes complications',
            'Heart failure risk',
            'Multiple organ dysfunction',
            'Reduced life expectancy'
        ]
    };
    
    return risks[this.bmiCategory] || risks['Normal weight'];
};

// Method to get ideal weight range
userSchema.methods.getIdealWeightRange = function() {
    if (!this.height) return null;
    
    const heightInM = this.height / 100;
    const minIdealWeight = Math.round(18.5 * heightInM * heightInM * 10) / 10;
    const maxIdealWeight = Math.round(24.9 * heightInM * heightInM * 10) / 10;
    
    return {
        min: minIdealWeight,
        max: maxIdealWeight,
        current: this.weight,
        difference: this.weight - ((minIdealWeight + maxIdealWeight) / 2)
    };
};

module.exports = mongoose.model('User', userSchema);
